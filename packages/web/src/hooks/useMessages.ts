import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import api, { getSocketUrl, refreshAccessToken } from '../lib/api';
import { useAuth } from '../store/authStore';
import type { ApiResponse } from '../types';

const unwrap = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export type MessageRequestStatus = 'none' | 'pending' | 'accepted' | 'declined' | 'ignored';

export interface MessageParticipant {
  _id: string;
  fullName: string;
  username: string;
}

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender: MessageParticipant | string;
  content: string;
  type: 'text' | 'image' | 'system';
  imageUrl?: string;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  _id: string;
  type: 'direct' | 'activity_group';
  participants: MessageParticipant[];
  activity?: { _id: string; title: string };
  lastMessage?: ChatMessage;
  lastMessageAt: string;
  unreadCount: number;
  isActive: boolean;
  mode: 'normal' | 'request';
  requestStatus: MessageRequestStatus;
  requestSender?: string;
  isDirect: boolean;
  isConnected: boolean;
  otherUserId: string | null;
  isRequest: boolean;
  canSend: boolean;
  needsResponse: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail {
  conversation: ConversationSummary;
  messages: ChatMessage[];
  meta?: { total: number; page: number; limit: number; pages: number };
}

const senderId = (message: ChatMessage): string =>
  typeof message.sender === 'string' ? message.sender : message.sender._id;

const dedupeMessages = (messages: ChatMessage[]): ChatMessage[] => {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message._id)) return false;
    seen.add(message._id);
    return true;
  });
};

const appendMessage = (messages: ChatMessage[], message: ChatMessage): ChatMessage[] =>
  dedupeMessages([...messages, message]).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

export const useConversations = () =>
  useQuery({
    queryKey: ['conversations'],
    queryFn: async () =>
      unwrap<ConversationSummary[]>(await api.get('/messages/conversations')),
  });

export const useConversation = (conversationId?: string | null) =>
  useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: async () =>
      unwrap<ConversationDetail>(
        await api.get(`/messages/conversations/${conversationId}`, {
          params: { limit: 100 },
        })
      ),
    enabled: !!conversationId,
  });

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: string; content: string }) =>
      unwrap<ChatMessage>(
        await api.post(`/messages/conversations/${conversationId}/messages`, { content })
      ),
    onSuccess: (message, variables) => {
      queryClient.setQueryData<ConversationDetail>(
        ['conversation', variables.conversationId],
        (old) =>
          old
            ? {
                ...old,
                messages: appendMessage(old.messages, message),
                conversation: {
                  ...old.conversation,
                  lastMessage: message,
                  lastMessageAt: message.createdAt,
                },
              }
            : old
      );
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useMarkConversationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) =>
      unwrap<unknown>(await api.put(`/messages/conversations/${conversationId}/read`)),
    onSuccess: (_data, conversationId) => {
      queryClient.setQueryData<ConversationDetail>(['conversation', conversationId], (old) =>
        old
          ? {
              ...old,
              conversation: { ...old.conversation, unreadCount: 0 },
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

export const useStartDirectConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap<ConversationSummary>(await api.post(`/messages/conversations/direct/${userId}`)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversations'] }),
  });
};

export type MessageRequestAction = 'accept' | 'ignore' | 'decline' | 'withdraw' | 'resend';

const REQUEST_ACTION_PATH: Record<MessageRequestAction, string> = {
  accept: 'accept',
  ignore: 'ignore',
  decline: 'decline',
  withdraw: 'withdraw',
  resend: 'resend',
};

export const useMessageRequestAction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conversationId,
      action,
    }: {
      conversationId: string;
      action: MessageRequestAction;
    }) =>
      unwrap<ConversationSummary>(
        await api.post(
          `/messages/conversations/${conversationId}/request/${REQUEST_ACTION_PATH[action]}`
        )
      ),
    onSuccess: (conversation) => {
      queryClient.setQueryData<ConversationDetail>(['conversation', conversation._id], (old) =>
        old ? { ...old, conversation } : old
      );
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'], refetchType: 'all' });
    },
  });
};

/** Keeps the open conversation and the conversation list live. */
export const useChatSocket = (activeConversationId?: string | null): Socket | null => {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    const socket = io(getSocketUrl(), {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    let refreshedForAuthError = false;

    // Access tokens are short-lived. If the socket reconnects after one expired,
    // refresh it once and let the accessToken state change recreate the socket.
    socket.on('connect_error', async (error) => {
      const message = error?.message || '';
      if (refreshedForAuthError || !/invalid token|no token/i.test(message)) return;

      refreshedForAuthError = true;
      try {
        await refreshAccessToken();
      } catch {
        // A rejected refresh token is handled by the API layer (logout + redirect).
      }
    });

    socket.on('new_message', (message: ChatMessage) => {
      const conversationId =
        typeof message.conversation === 'string'
          ? message.conversation
          : (message.conversation as unknown as { _id: string })?._id;
      if (!conversationId) return;

      queryClient.setQueryData<ConversationDetail>(['conversation', conversationId], (old) => {
        if (!old) return old;
        return {
          ...old,
          messages: appendMessage(old.messages, { ...message, conversation: conversationId }),
          conversation: {
            ...old.conversation,
            lastMessage: { ...message, conversation: conversationId },
            lastMessageAt: message.createdAt,
          },
        };
      });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    socket.on('messages_read', ({ userId }: { userId: string }) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void userId;
    });

    socket.on('message_update', () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    });

    socket.on(
      'message_request_update',
      ({ conversationId }: { conversationId: string }) => {
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        queryClient.invalidateQueries({ queryKey: ['conversation', conversationId] });
        queryClient.invalidateQueries({ queryKey: ['notifications'], refetchType: 'all' });
      }
    );

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, queryClient]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !activeConversationId) return;
    socket.emit('join_conversation', activeConversationId);
    return () => {
      socket.emit('leave_conversation', activeConversationId);
    };
    // `accessToken` is included so the conversation is re-joined whenever a
    // token refresh recreates the socket.
  }, [activeConversationId, accessToken]);

  return socketRef.current;
};

export const getMessageSenderId = senderId;

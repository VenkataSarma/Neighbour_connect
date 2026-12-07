import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type {
  ApiResponse,
  ChatMessage,
  ConversationDetail,
  ConversationSummary,
  MessageRequestStatus,
} from '../types';

const unwrap = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export type MessageRequestAction = 'accept' | 'ignore' | 'decline' | 'withdraw' | 'resend';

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

export const getMessageSenderId = (message: ChatMessage): string =>
  typeof message.sender === 'string' ? message.sender : message.sender._id;

export const useConversations = () =>
  useQuery({
    queryKey: ['conversations'],
    queryFn: async () =>
      unwrap<ConversationSummary[]>(await api.get('/messages/conversations')),
    refetchInterval: 30_000,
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
        (old: ConversationDetail | undefined) =>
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
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });
};

export const useMarkConversationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) =>
      unwrap<unknown>(await api.put(`/messages/conversations/${conversationId}/read`)),
    onSuccess: (_data, conversationId) => {
      queryClient.setQueryData<ConversationDetail>(['conversation', conversationId], (old: ConversationDetail | undefined) =>
        old ? { ...old, conversation: { ...old.conversation, unreadCount: 0 } } : old
      );
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });
};

export const useStartDirectConversation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrap<ConversationSummary>(await api.post(`/messages/conversations/direct/${userId}`)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};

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
      queryClient.setQueryData<ConversationDetail>(['conversation', conversation._id], (old: ConversationDetail | undefined) =>
        old ? { ...old, conversation } : old
      );
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export const useActivityConversation = (activityId?: string | null, enabled = true) =>
  useQuery({
    queryKey: ['activityConversation', activityId],
    enabled: !!activityId && enabled,
    retry: false,
    queryFn: async () =>
      unwrap<{ _id: string }>(
        await api.get(`/messages/conversations/activity/${activityId}`)
      ),
  });

export const totalUnreadMessages = (conversations?: ConversationSummary[]): number =>
  (conversations ?? []).reduce((sum, conversation) => sum + (conversation.unreadCount || 0), 0);

export const requestStatusLabel: Record<MessageRequestStatus, string> = {
  none: 'Message',
  pending: 'Request pending',
  accepted: 'Connected',
  declined: 'Declined',
  ignored: 'Ignored',
};

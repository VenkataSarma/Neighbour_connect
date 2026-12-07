import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, type Socket } from 'socket.io-client';
import { getSocketUrl, refreshAccessToken } from '../lib/api';
import { useAuth } from './authStore';
import type { ChatMessage, ConversationDetail } from '../types';

interface RealtimeContextType {
  connected: boolean;
  joinConversation: (conversationId: string) => void;
  leaveConversation: (conversationId: string) => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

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

const conversationIdOf = (message: ChatMessage): string | undefined => {
  if (typeof message.conversation === 'string') return message.conversation;
  return (message.conversation as unknown as { _id?: string } | undefined)?._id;
};

export const RealtimeProvider = ({ children }: { children: ReactNode }) => {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = React.useState(false);

  useEffect(() => {
    if (!accessToken) return;

    const socket = io(getSocketUrl(), {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    let refreshedForAuthError = false;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('connect_error', async (error: Error) => {
      if (refreshedForAuthError) return;
      if (!/invalid token|no token|authentication/i.test(error?.message || '')) return;
      refreshedForAuthError = true;
      try {
        await refreshAccessToken();
      } catch {
        // A rejected refresh token is handled by the API layer (logout).
      }
    });

    socket.on('new_message', (message: ChatMessage) => {
      const conversationId = conversationIdOf(message);
      if (!conversationId) return;

      queryClient.setQueryData<ConversationDetail>(
        ['conversation', conversationId],
        (old: ConversationDetail | undefined) => {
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
        }
      );
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    });

    socket.on('messages_read', ({ userId }: { userId: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      void queryClient.invalidateQueries({ queryKey: ['conversation'] });
      void userId;
    });

    socket.on('message_update', ({ conversationId }: { conversationId?: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: ['conversation', conversationId] });
      }
    });

    socket.on('message_request_update', ({ conversationId }: { conversationId?: string }) => {
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (conversationId) {
        void queryClient.invalidateQueries({ queryKey: ['conversation', conversationId] });
      }
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [accessToken, queryClient]);

  const joinConversation = useCallback((conversationId: string) => {
    socketRef.current?.emit('join_conversation', conversationId);
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    socketRef.current?.emit('leave_conversation', conversationId);
  }, []);

  const value = useMemo(
    () => ({ connected, joinConversation, leaveConversation }),
    [connected, joinConversation, leaveConversation]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
};

export const useRealtime = (): RealtimeContextType => {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used within RealtimeProvider');
  return context;
};

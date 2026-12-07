import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { StackScreenProps } from '@react-navigation/stack';
import { AlertCircle, Check, Clock, MessageCircle, Send } from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { ErrorState, LoadingState } from '../components/ui/States';
import {
  getMessageSenderId,
  useConversation,
  useMarkConversationRead,
  useMessageRequestAction,
  useSendMessage,
  type MessageRequestAction,
} from '../hooks/useMessages';
import { getErrorMessage } from '../lib/errors';
import { useRealtime } from '../store/realtime';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/authStore';
import type { ChatMessage, ConversationSummary, MessageParticipant } from '../types';

type Props = StackScreenProps<RootStackParamList, 'Chat'>;

const displayName = (participant?: MessageParticipant | string | null): string => {
  if (!participant) return 'User';
  if (typeof participant === 'string') return 'User';
  return participant.fullName || participant.username || 'User';
};

const otherParticipant = (
  conversation: ConversationSummary,
  currentUserId?: string
): MessageParticipant | undefined =>
  conversation.participants.find((participant) => participant._id !== currentUserId);

const conversationTitle = (
  conversation: ConversationSummary,
  currentUserId?: string
): string => {
  if (conversation.type === 'activity_group') {
    return conversation.activity?.title ?? 'Activity chat';
  }
  return displayName(otherParticipant(conversation, currentUserId));
};

const statusLabel = (conversation: ConversationSummary): string => {
  if (conversation.type === 'activity_group') {
    return conversation.isConnected ? 'Group chat' : 'Activity group';
  }
  if (!conversation.isRequest) return conversation.isConnected ? 'Connected' : 'Direct chat';
  if (conversation.requestStatus === 'pending') {
    return conversation.needsResponse ? 'Message request' : 'Request sent';
  }
  if (conversation.requestStatus === 'accepted') return 'Chatting';
  return conversation.requestStatus === 'ignored' ? 'Ignored' : 'Declined';
};

const formatClock = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export const ChatPage = ({ route }: Props) => {
  const { conversationId } = route.params;
  const { user } = useAuth();
  const { joinConversation, leaveConversation } = useRealtime();

  const conversationQuery = useConversation(conversationId);
  const sendMessage = useSendMessage();
  const markRead = useMarkConversationRead();
  const requestAction = useMessageRequestAction();

  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const detail = conversationQuery.data;
  const conversation = detail?.conversation;
  const messages = detail?.messages ?? [];

  useEffect(() => {
    joinConversation(conversationId);
    return () => leaveConversation(conversationId);
  }, [conversationId, joinConversation, leaveConversation]);

  const unreadCount = conversation?.unreadCount ?? 0;
  useEffect(() => {
    if (conversation && unreadCount > 0) {
      markRead.mutate(conversation._id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?._id, unreadCount]);

  useEffect(() => {
    if (!messages.length) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages.length]);

  const handleSend = () => {
    const content = draft.trim();
    if (!conversationId || !content || !conversation?.canSend) return;
    setSendError(null);
    sendMessage.mutate(
      { conversationId, content },
      {
        onSuccess: () => setDraft(''),
        onError: (error) =>
          setSendError(getErrorMessage(error, 'Could not send the message.')),
      }
    );
  };

  const runAction = (action: MessageRequestAction) => {
    setActionError(null);
    requestAction.mutate(
      { conversationId, action },
      {
        onError: (error) =>
          setActionError(getErrorMessage(error, 'Could not update the message request.')),
      }
    );
  };

  if (conversationQuery.isLoading) {
    return (
      <Screen padded={false}>
        <View className="px-4 pt-3">
          <ScreenHeader title="Conversation" />
        </View>
        <LoadingState label="Opening conversation…" />
      </Screen>
    );
  }

  if (conversationQuery.isError || !conversation) {
    return (
      <Screen padded={false}>
        <View className="px-4 pt-3">
          <ScreenHeader title="Conversation" />
        </View>
        <ErrorState
          message="This conversation is unavailable or you no longer have access."
          onRetry={() => void conversationQuery.refetch()}
        />
      </Screen>
    );
  }

  const title = conversationTitle(conversation, user?._id);
  const status = statusLabel(conversation);
  const isRequestPending =
    conversation.isRequest && conversation.requestStatus === 'pending';
  const isClosedRequest =
    conversation.isRequest &&
    ['declined', 'ignored', 'none'].includes(conversation.requestStatus);
  const canSend = conversation.canSend;

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="px-4 pt-3">
          <ScreenHeader
            title={title}
            subtitle={status}
            right={<Avatar name={title} size="sm" />}
          />
        </View>

        {isRequestPending && conversation.needsResponse ? (
          <View className="mx-4 mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
            <View className="flex-row items-start">
              <Clock size={18} color="#d97706" style={{ marginTop: 2 }} />
              <View className="flex-1 ml-2">
                <Text className="font-semibold text-amber-800">Message request</Text>
                <Text className="text-sm text-amber-700 mt-0.5">
                  {title} sent you a message request. Accept it to chat normally, or ignore and
                  decline it.
                </Text>
              </View>
            </View>
            <View className="flex-row flex-wrap mt-3">
              <Button
                title="Accept request"
                size="sm"
                loading={requestAction.isPending}
                onPress={() => runAction('accept')}
                className="mr-2 mb-1"
              />
              <Button
                title="Ignore"
                variant="outline"
                size="sm"
                disabled={requestAction.isPending}
                onPress={() => runAction('ignore')}
                className="mr-2 mb-1"
              />
              <Button
                title="Decline"
                variant="ghost"
                size="sm"
                disabled={requestAction.isPending}
                onPress={() => runAction('decline')}
                className="mb-1"
              />
            </View>
          </View>
        ) : null}

        {isRequestPending && !conversation.needsResponse ? (
          <View className="mx-4 mb-3 flex-row items-center rounded-xl bg-sky-50 p-3">
            <Clock size={18} color="#0284c7" />
            <Text className="flex-1 text-sm text-slate-700 mx-2">
              Your request is waiting for {title}. You can still send a short introduction.
            </Text>
            <Button
              title="Withdraw"
              variant="outline"
              size="sm"
              loading={requestAction.isPending}
              onPress={() => runAction('withdraw')}
            />
          </View>
        ) : null}

        {isClosedRequest ? (
          <View className="mx-4 mb-3 flex-row items-center rounded-xl bg-slate-100 p-3">
            <AlertCircle size={18} color="#64748b" />
            <Text className="flex-1 text-sm text-slate-600 mx-2">
              This request was{' '}
              {conversation.requestStatus === 'ignored'
                ? 'ignored'
                : conversation.requestStatus === 'declined'
                  ? 'declined'
                  : 'withdrawn'}
              . Send a new request to continue.
            </Text>
            <Button
              title="Send again"
              variant="outline"
              size="sm"
              loading={requestAction.isPending}
              onPress={() => runAction('resend')}
            />
          </View>
        ) : null}

        {actionError ? (
          <Text className="px-4 pb-2 text-sm text-red-600">{actionError}</Text>
        ) : null}

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item._id}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16 px-6">
              <MessageCircle size={40} color="#94a3b8" />
              <Text className="font-semibold text-slate-800 mt-3">No messages yet</Text>
              <Text className="text-sm text-slate-500 text-center mt-1">
                {isRequestPending && conversation.needsResponse
                  ? 'Accept the request to start chatting.'
                  : 'Say hello to get the conversation started.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const own = getMessageSenderId(item) === user?._id;
            if (item.type === 'system') {
              return (
                <View className="items-center my-2">
                  <Text className="text-xs text-slate-500 text-center">{item.content}</Text>
                </View>
              );
            }
            return (
              <View className={`flex-row mb-2.5 ${own ? 'justify-end' : 'justify-start'}`}>
                <View
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                    own ? 'bg-sky-500 rounded-br-sm' : 'bg-white border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  <Text className={`text-sm ${own ? 'text-white' : 'text-slate-900'}`}>
                    {item.content}
                  </Text>
                  <View className="flex-row items-center justify-end mt-1">
                    {own && item.readBy.length > 1 ? (
                      <Check size={12} color="rgba(255,255,255,0.8)" style={{ marginRight: 3 }} />
                    ) : null}
                    <Text
                      className={`text-[10px] ${own ? 'text-white/80' : 'text-slate-400'}`}
                    >
                      {formatClock(item.createdAt)}
                      {own ? ` · ${item.readBy.length > 1 ? 'Read' : 'Sent'}` : ''}
                    </Text>
                  </View>
                </View>
              </View>
            );
          }}
        />

        <SafeAreaView edges={['bottom']} className="bg-white border-t border-slate-200">
          <View className="px-4 py-3">
            {sendError ? <Text className="mb-2 text-sm text-red-600">{sendError}</Text> : null}
            <View className="flex-row items-end">
              <TextInput
                value={draft}
                onChangeText={setDraft}
                editable={canSend && !sendMessage.isPending}
                placeholder={
                  canSend
                    ? 'Type a message…'
                    : isRequestPending
                      ? 'Accept the request to reply'
                      : 'This conversation is closed'
                }
                placeholderTextColor="#94a3b8"
                multiline
                className="flex-1 bg-slate-100 rounded-2xl px-4 py-2.5 text-slate-900 mr-2"
                style={{ maxHeight: 120 }}
              />
              <Pressable
                onPress={handleSend}
                disabled={!draft.trim() || !canSend || sendMessage.isPending}
                className={`w-11 h-11 rounded-full items-center justify-center ${
                  !draft.trim() || !canSend || sendMessage.isPending
                    ? 'bg-slate-300'
                    : 'bg-sky-500'
                }`}
              >
                <Send size={18} color="#ffffff" />
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

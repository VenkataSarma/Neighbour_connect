import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MessageCircle, Plus, Search } from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PillTabs } from '../components/ui/Controls';
import { Screen } from '../components/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { useConversations } from '../hooks/useMessages';
import { useUnreadNotificationCount } from '../hooks/useNotifications';
import { timeAgo } from '../lib/format';
import { useAuth } from '../store/authStore';
import type { ConversationSummary, MessageParticipant } from '../types';

type MessageTab = 'messages' | 'requests';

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
  if (!conversation.isRequest) return conversation.isConnected ? 'Connected' : 'Group chat';
  if (conversation.requestStatus === 'pending') {
    return conversation.needsResponse ? 'Message request' : 'Request sent';
  }
  if (conversation.requestStatus === 'accepted') return 'Chatting';
  return conversation.requestStatus === 'ignored' ? 'Ignored' : 'Declined';
};

const statusVariant = (
  conversation: ConversationSummary
): 'warning' | 'success' | 'danger' | 'default' => {
  if (conversation.isRequest && conversation.requestStatus === 'pending') {
    return conversation.needsResponse ? 'warning' : 'default';
  }
  if (conversation.requestStatus === 'accepted') return 'success';
  if (conversation.requestStatus === 'declined' || conversation.requestStatus === 'ignored') {
    return 'danger';
  }
  return 'default';
};

const ConversationRow = ({
  conversation,
  currentUserId,
  onPress,
}: {
  conversation: ConversationSummary;
  currentUserId?: string;
  onPress: () => void;
}) => {
  const title = conversationTitle(conversation, currentUserId);
  const last = conversation.lastMessage;
  const lastSenderId = last
    ? typeof last.sender === 'string'
      ? last.sender
      : last.sender._id
    : undefined;
  const preview = last
    ? `${lastSenderId === currentUserId ? 'You: ' : ''}${last.content}`
    : conversation.isRequest && conversation.needsResponse
      ? 'Message request — respond to start chatting'
      : 'No messages yet';

  return (
    <Pressable onPress={onPress} className="mb-2">
      <Card className="flex-row items-start">
        <Avatar name={title} size="md" />
        <View className="flex-1 ml-3">
          <View className="flex-row items-start justify-between">
            <Text className="text-sm font-bold text-slate-900 flex-1 mr-2" numberOfLines={1}>
              {title}
            </Text>
            <Text className="text-[11px] text-slate-400">
              {timeAgo(conversation.lastMessageAt)}
            </Text>
          </View>
          <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
            {preview}
          </Text>
          <View className="flex-row items-center mt-1.5">
            <Badge variant={statusVariant(conversation)}>{statusLabel(conversation)}</Badge>
            {conversation.unreadCount > 0 ? (
              <View className="ml-auto min-w-[20px] h-5 rounded-full bg-sky-500 items-center justify-center px-1.5">
                <Text className="text-white text-[10px] font-bold">
                  {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Card>
    </Pressable>
  );
};

export const MessagesPage = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const conversationsQuery = useConversations();
  const unreadQuery = useUnreadNotificationCount();

  const [tab, setTab] = useState<MessageTab>('messages');
  const [search, setSearch] = useState('');

  const conversations = conversationsQuery.data ?? [];

  const normalConversations = conversations.filter(
    (item) => !item.isRequest || item.requestStatus === 'accepted'
  );
  const requestConversations = conversations.filter(
    (item) => item.isRequest && item.requestStatus !== 'accepted'
  );
  const incomingRequestCount = requestConversations.filter(
    (item) => item.requestStatus === 'pending' && item.needsResponse
  ).length;

  const visibleConversations = useMemo(() => {
    const source = tab === 'requests' ? requestConversations : normalConversations;
    const text = search.trim().toLowerCase();
    if (!text) return source;
    return source.filter((item) => {
      const title = conversationTitle(item, user?._id).toLowerCase();
      const preview = item.lastMessage?.content.toLowerCase() ?? '';
      return title.includes(text) || preview.includes(text);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations, tab, search, user?._id]);

  const refresh = () => {
    void conversationsQuery.refetch();
    void unreadQuery.refetch();
  };

  return (
    <Screen scroll refreshing={conversationsQuery.isRefetching} onRefresh={refresh}>
      <AppHeader
        title="Messages"
        subtitle="Chats and message requests"
        onNotifications={() => navigation.navigate('Notifications')}
        unreadCount={unreadQuery.data ?? 0}
      />

      <View className="flex-row items-center mb-3">
        <View className="flex-1 flex-row items-center bg-white border border-slate-200 rounded-xl px-3 py-2 mr-2">
          <Search size={17} color="#94a3b8" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search conversations"
            placeholderTextColor="#94a3b8"
            className="flex-1 ml-2 text-slate-900 py-1"
            autoCapitalize="none"
            returnKeyType="search"
          />
        </View>
        <Button
          title="New"
          size="sm"
          onPress={() => navigation.navigate('NewChat')}
          icon={<Plus size={15} color="#ffffff" />}
        />
      </View>

      <PillTabs<MessageTab>
        tabs={[
          { id: 'messages', label: 'Chats' },
          { id: 'requests', label: 'Requests', badge: incomingRequestCount },
        ]}
        value={tab}
        onChange={setTab}
      />

      <View className="mt-4">
        {conversationsQuery.isLoading ? (
          <LoadingState label="Loading conversations…" />
        ) : conversationsQuery.isError ? (
          <ErrorState onRetry={refresh} />
        ) : visibleConversations.length === 0 ? (
          <EmptyState
            title="No conversations here yet"
            message={
              tab === 'requests'
                ? 'Message requests will appear here.'
                : 'Start a chat with anyone in your neighbourhood.'
            }
            actionLabel="New conversation"
            onAction={() => navigation.navigate('NewChat')}
          />
        ) : (
          visibleConversations.map((conversation) => (
            <ConversationRow
              key={conversation._id}
              conversation={conversation}
              currentUserId={user?._id}
              onPress={() => {
                setTab(
                  conversation.isRequest && conversation.requestStatus !== 'accepted'
                    ? 'requests'
                    : 'messages'
                );
                navigation.navigate('Chat', { conversationId: conversation._id });
              }}
            />
          ))
        )}

        {!conversationsQuery.isLoading && !conversationsQuery.isError ? (
          <View className="flex-row items-center justify-center mt-2 mb-6">
            <MessageCircle size={13} color="#94a3b8" />
            <Text className="text-xs text-slate-500 ml-1">
              {conversations.length}{' '}
              {conversations.length === 1 ? 'conversation' : 'conversations'} total
            </Text>
          </View>
        ) : null}
      </View>
    </Screen>
  );
};

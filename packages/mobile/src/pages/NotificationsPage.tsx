import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  MessageCircle,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import {
  useDeleteNotification,
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
} from '../hooks/useNotifications';
import { useRespondToConnectionRequest } from '../hooks/useProfile';
import { confirmAction } from '../lib/dialog';
import { getErrorMessage } from '../lib/errors';
import { timeAgo } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import type { NotificationItem } from '../types';

type Props = StackScreenProps<RootStackParamList, 'Notifications'>;

const notificationIcon = (type: string) => {
  switch (type) {
    case 'connection_request':
    case 'connection_accepted':
      return <UserPlus size={14} color="#0284c7" />;
    case 'new_message':
    case 'message_request':
      return <MessageCircle size={14} color="#0284c7" />;
    case 'request_approved':
      return <CheckCircle2 size={14} color="#0284c7" />;
    case 'request_rejected':
      return <XCircle size={14} color="#0284c7" />;
    case 'join_request':
    case 'activity_joined':
    case 'activity_updated':
    case 'activity_cancelled':
    case 'activity_reminder':
      return <CalendarDays size={14} color="#0284c7" />;
    case 'mention':
      return <Users size={14} color="#0284c7" />;
    default:
      return <Bell size={14} color="#0284c7" />;
  }
};

export const NotificationsPage = ({ navigation }: Props) => {
  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationAsRead();
  const markAllRead = useMarkAllNotificationsAsRead();
  const deleteNotification = useDeleteNotification();
  const respond = useRespondToConnectionRequest();

  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const notifications = notificationsQuery.data?.data ?? [];
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const handleOpen = (notification: NotificationItem) => {
    if (!notification.isRead) markRead.mutate(notification._id);
    const { conversationId, activityId, userId } = notification.data ?? {};
    if (conversationId) {
      navigation.navigate('Chat', { conversationId });
      return;
    }
    if (activityId) {
      navigation.navigate('ActivityDetail', { id: activityId });
      return;
    }
    if (userId) {
      navigation.navigate('UserProfile', { userId });
    }
  };

  const handleRespond = (notification: NotificationItem, action: 'accept' | 'reject') => {
    const connectionId = notification.data?.connectionId;
    if (!connectionId) return;
    setError(null);
    setActingId(notification._id);
    respond.mutate(
      { connectionId, action },
      {
        onError: (mutationError) =>
          setError(getErrorMessage(mutationError, 'Could not update the connection request.')),
        onSettled: () => setActingId(null),
      }
    );
  };

  const handleDelete = async (notification: NotificationItem) => {
    if (!(await confirmAction('Delete notification?', undefined, 'Delete', true))) return;
    setError(null);
    deleteNotification.mutate(notification._id, {
      onError: (mutationError) =>
        setError(getErrorMessage(mutationError, 'Could not delete the notification.')),
    });
  };

  const refresh = () => {
    void notificationsQuery.refetch();
  };

  return (
    <Screen scroll refreshing={notificationsQuery.isRefetching} onRefresh={refresh}>
      <ScreenHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
        right={
          <View className="flex-row items-center">
            <Pressable
              onPress={refresh}
              hitSlop={8}
              className="w-9 h-9 rounded-full bg-white border border-slate-200 items-center justify-center mr-2"
            >
              <RefreshCw size={15} color="#0f172a" />
            </Pressable>
            <Button
              title="Read all"
              variant="ghost"
              size="sm"
              disabled={unreadCount === 0}
              loading={markAllRead.isPending}
              onPress={() =>
                markAllRead.mutate(undefined, {
                  onError: (mutationError) =>
                    setError(
                      getErrorMessage(mutationError, 'Could not mark notifications as read.')
                    ),
                })
              }
              icon={<Check size={14} color="#475569" />}
            />
          </View>
        }
      />

      {error ? (
        <View className="rounded-xl px-4 py-3 mb-3 border bg-red-50 border-red-200">
          <Text className="text-sm text-red-700">{error}</Text>
        </View>
      ) : null}

      {notificationsQuery.isLoading ? (
        <LoadingState label="Loading notifications…" />
      ) : notificationsQuery.isError ? (
        <ErrorState onRetry={refresh} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          message="Connection requests, activity updates and messages will show up here."
        />
      ) : (
        notifications.map((notification) => {
          const canRespond =
            notification.type === 'connection_request' && !!notification.data?.connectionId;
          return (
            <Pressable key={notification._id} onPress={() => handleOpen(notification)}>
              <Card
                className={`mb-3 ${
                  notification.isRead ? '' : 'border-l-4 border-l-sky-500'
                }`}
              >
                <View className="flex-row items-start">
                  <View className="relative mr-3">
                    <Avatar
                      src={notification.sender ? undefined : undefined}
                      name={notification.sender?.fullName}
                      size="md"
                    />
                    <View className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-sky-100 border border-white items-center justify-center">
                      {notificationIcon(notification.type)}
                    </View>
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-start justify-between">
                      <Text className="text-sm font-bold text-slate-900 flex-1 mr-2">
                        {notification.title}
                      </Text>
                      {!notification.isRead ? (
                        <View className="w-2 h-2 rounded-full bg-sky-500 mt-1.5" />
                      ) : null}
                    </View>
                    <Text className="text-sm text-slate-600 mt-1">{notification.body}</Text>
                    <Text className="text-[11px] text-slate-400 mt-1.5">
                      {timeAgo(notification.createdAt)}
                    </Text>

                    {canRespond ? (
                      <View className="flex-row items-center mt-3">
                        <Button
                          title="Accept"
                          size="sm"
                          loading={actingId === notification._id}
                          onPress={() => handleRespond(notification, 'accept')}
                          className="mr-2"
                        />
                        <Button
                          title="Decline"
                          variant="outline"
                          size="sm"
                          disabled={actingId === notification._id}
                          onPress={() => handleRespond(notification, 'reject')}
                        />
                      </View>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => void handleDelete(notification)}
                    hitSlop={8}
                    className="ml-2 p-1.5"
                  >
                    <Trash2 size={15} color="#94a3b8" />
                  </Pressable>
                </View>
              </Card>
            </Pressable>
          );
        })
      )}
    </Screen>
  );
};

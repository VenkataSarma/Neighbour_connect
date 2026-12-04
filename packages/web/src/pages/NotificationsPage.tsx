import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCircle2,
  XCircle,
  CalendarDays,
  MessageCircle,
  UserPlus,
  Users,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
  type NotificationItem,
} from '../hooks/useNotifications';
import { getErrorMessage, useRespondToConnectionRequest } from '../hooks/useProfile';

const timeAgo = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const notificationIcon = (type: string) => {
  switch (type) {
    case 'connection_request':
    case 'connection_accepted':
      return <UserPlus size={18} />;
    case 'new_message':
      return <MessageCircle size={18} />;
    case 'request_approved':
      return <CheckCircle2 size={18} />;
    case 'request_rejected':
      return <XCircle size={18} />;
    case 'join_request':
    case 'activity_joined':
    case 'activity_updated':
    case 'activity_cancelled':
    case 'activity_reminder':
      return <CalendarDays size={18} />;
    case 'mention':
      return <Users size={18} />;
    default:
      return <Bell size={18} />;
  }
};

export const NotificationsPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch, isFetching } = useNotifications();
  const markRead = useMarkNotificationAsRead();
  const markAllRead = useMarkAllNotificationsAsRead();
  const respond = useRespondToConnectionRequest();
  const [actionError, setActionError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const notifications = data?.data ?? [];
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  const handleOpen = (notification: NotificationItem) => {
    if (!notification.isRead) {
      markRead.mutate({ notificationId: notification._id });
    }
    const conversationId = notification.data?.conversationId;
    if (conversationId) {
      navigate(`/messages/${conversationId}`);
    }
  };

  const handleRespond = (notification: NotificationItem, action: 'accept' | 'reject') => {
    const connectionId = notification.data?.connectionId;
    if (!connectionId) return;
    setActionError(null);
    setActingId(notification._id);
    respond.mutate(
      { connectionId, action },
      {
        // The backend turns this card into the accepted/declined record and
        // marks it unread again, so leave it unread to surface the update.
        onError: (error) =>
          setActionError(getErrorMessage(error, 'Could not update the connection request.')),
        onSettled: () => setActingId(null),
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)]">Notifications</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />}
            onClick={() => refetch()}
          >
            Refresh
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Check size={16} />}
            disabled={unreadCount === 0 || markAllRead.isPending}
            loading={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            Mark All Read
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-400">
          {actionError}
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Card key={item} padding="md" className="animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-[var(--border)]" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 bg-[var(--border)] rounded" />
                  <div className="h-3 w-2/3 bg-[var(--border)] rounded" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {isError && (
        <Card padding="lg" className="text-center">
          <p className="text-[var(--text-secondary)]">Could not load notifications.</p>
          <Button className="mt-4" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </Card>
      )}

      {!isLoading && !isError && notifications.length === 0 && (
        <Card padding="lg" className="text-center">
          <Bell size={48} className="mx-auto text-[var(--text-secondary)] mb-4 opacity-60" />
          <h2 className="text-xl font-semibold text-[var(--text)] mb-2">No notifications</h2>
          <p className="text-[var(--text-secondary)]">
            When someone sends you a connection request or joins your activity, it will show up here.
          </p>
        </Card>
      )}

      {!isLoading && !isError && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const isConnectionRequest = notification.type === 'connection_request';
            const canRespond = isConnectionRequest && !!notification.data?.connectionId;
            return (
              <Card
                key={notification._id}
                padding="md"
                className={notification.isRead ? '' : 'border-l-4 border-l-[var(--accent)]'}
                onClick={() => handleOpen(notification)}
              >
                <div className="flex items-start gap-4">
                  <div className="relative flex-shrink-0">
                    <Avatar
                      size="md"
                      fallback={notification.sender?.fullName || 'User'}
                    />
                    <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center border border-[var(--card)]">
                      {notificationIcon(notification.type)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-1">
                      <h3 className="font-semibold text-[var(--text)]">{notification.title}</h3>
                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-[var(--accent)] rounded-full flex-shrink-0 mt-2" />
                      )}
                    </div>
                    <p className="text-sm text-[var(--text-secondary)] mb-2">{notification.body}</p>
                    <div className="text-xs text-[var(--text-secondary)]">{timeAgo(notification.createdAt)}</div>

                    {canRespond && (
                      <div className="flex gap-2 mt-3" onClick={(event) => event.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="primary"
                          loading={actingId === notification._id}
                          onClick={() => handleRespond(notification, 'accept')}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actingId === notification._id}
                          onClick={() => handleRespond(notification, 'reject')}
                        >
                          Decline
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

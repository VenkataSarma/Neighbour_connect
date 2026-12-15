import type { ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Users,
  UsersRound,
} from 'lucide-react';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ShareActivityButton } from '../components/ui/ShareActivityButton';
import {
  useProfile,
  useUserActivities,
  useUserConnections,
} from '../hooks/useProfile';
import { resolveAssetUrl } from '../lib/api';
import { useAuth } from '../store/authStore';
import type { Activity, ParticipantStatus, ProfileConnection } from '../types';

type HistoryTab = 'created' | 'joined' | 'connections';

const TABS: { id: HistoryTab; label: string; icon: ReactNode }[] = [
  { id: 'created', label: 'Activities Created', icon: <CalendarDays size={16} /> },
  { id: 'joined', label: 'Activities Joined', icon: <CheckCircle2 size={16} /> },
  { id: 'connections', label: 'Connections', icon: <Users size={16} /> },
];

const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
};

const formatTime = (value?: string): string => {
  if (!value) return '';
  const [hours, minutes] = value.split(':');
  const hour = Number(hours);
  if (Number.isNaN(hour)) return value;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${minutes} ${suffix}`;
};

const titleCase = (value: string): string =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : '';

const ActivityHistoryCard = ({
  activity,
  participationStatus,
  mode,
}: {
  activity: Activity;
  participationStatus?: ParticipantStatus | null;
  mode: 'created' | 'joined';
}) => (
  <div className="relative">
    <Link
      to={`/activities/${activity._id}`}
      className="block rounded-lg border border-[var(--border)] bg-[var(--card)] p-5 pr-14 transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg)]"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-16 w-16 flex-shrink-0 flex-col items-center justify-center rounded-lg bg-[var(--accent-light)] text-[var(--accent)]">
          <span className="text-2xl font-bold leading-none">
            {activity.date ? new Date(activity.date).getDate() : '—'}
          </span>
          <span className="text-xs uppercase">
            {activity.date
              ? new Date(activity.date).toLocaleDateString('en-US', { month: 'short' })
              : '—'}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-semibold text-[var(--text)]">{activity.title}</h3>
            <div className="flex flex-wrap gap-2">
              {participationStatus && (
                <Badge variant="info" size="sm">{titleCase(participationStatus)}</Badge>
              )}
              <Badge
                variant={activity.status === 'open' ? 'success' : 'secondary'}
                size="sm"
              >
                {titleCase(activity.status)}
              </Badge>
            </div>
          </div>

          <p className="mt-1 text-sm text-[var(--text-secondary)] line-clamp-2">
            {activity.description}
          </p>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={15} /> {formatDate(activity.date)}
            </span>
            {activity.startTime && (
              <span className="flex items-center gap-1.5">
                <Clock size={15} /> {formatTime(activity.startTime)}
                {activity.endTime ? ` – ${formatTime(activity.endTime)}` : ''}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <MapPin size={15} /> {[activity.locality, activity.city].filter(Boolean).join(', ') || 'Location not set'}
            </span>
            <span className="flex items-center gap-1.5">
              <UsersRound size={15} /> {activity.currentParticipants}/{activity.maxParticipants} participants
            </span>
            {activity.categoryName && (
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} /> {activity.categoryName}
                {activity.subcategory ? ` · ${activity.subcategory}` : ''}
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Badge variant="default" size="sm">
              {mode === 'created' ? 'Organized by you' : 'You participated'}
            </Badge>
            <span>· {activity.participationType === 'open' ? 'Open to all' : titleCase(activity.participationType)}</span>
            <span className="ml-auto text-[var(--accent)]">View details →</span>
          </div>
        </div>
      </div>
    </Link>
    <div className="absolute right-3 top-3">
      <ShareActivityButton activityId={activity._id} title={activity.title} compact />
    </div>
  </div>
);

const ConnectionHistoryCard = ({ connection }: { connection: ProfileConnection }) => (
  <Link
    to={`/profile/${connection.user?._id}`}
    className="flex items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg)]"
  >
    <Avatar
      size="lg"
      src={resolveAssetUrl(connection.profilePhoto)}
      fallback={connection.user?.fullName}
    />
    <div className="min-w-0 flex-1">
      <p className="font-medium text-[var(--text)] truncate">
        {connection.user?.fullName ?? 'User'}
      </p>
      <p className="text-sm text-[var(--text-secondary)] truncate">
        @{connection.user?.username ?? 'user'} · Connected {formatDate(connection.connectedAt)}
      </p>
    </div>
    <Badge variant="success" size="sm">Connected</Badge>
  </Link>
);

export const HistoryPage = () => {
  const { userId: routeUserId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const userId = routeUserId || user?._id;
  const paramTab = searchParams.get('tab');
  const activeTab: HistoryTab =
    paramTab === 'joined' || paramTab === 'connections' || paramTab === 'created'
      ? paramTab
      : 'created';

  const { data: profile, isLoading: profileLoading } = useProfile(userId);
  const { data: activities, isLoading: activitiesLoading } = useUserActivities(userId);
  const { data: connections, isLoading: connectionsLoading } = useUserConnections(userId);

  const isLoading = profileLoading || activitiesLoading || connectionsLoading;
  const counts: Record<HistoryTab, number> = {
    created: activities?.organized?.length ?? 0,
    joined: activities?.joined?.length ?? 0,
    connections: connections?.length ?? 0,
  };

  const selectTab = (tab: HistoryTab) => setSearchParams({ tab });
  const profileName = profile?.user?.fullName || (userId === user?._id ? 'Your' : 'This user');

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-3 flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-3xl font-bold text-[var(--text)]">Activity & connection history</h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            {profileName === 'Your' ? 'Everything you have created, joined and connected with.' : `${profileName}'s full history.`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/profile/${userId}`)}
        >
          View profile
        </Button>
      </div>

      <Card padding="none">
        <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] px-4 scrollbar-hide">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {tab.icon}
              {tab.label} ({counts[tab.id]})
            </button>
          ))}
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-28 animate-pulse rounded-lg bg-[var(--border)]" />
              ))}
            </div>
          ) : activeTab === 'created' ? (
            activities?.organized?.length ? (
              <div className="space-y-3">
                {activities.organized.map((activity) => (
                  <ActivityHistoryCard key={activity._id} activity={activity} mode="created" />
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                No activities created yet.
              </p>
            )
          ) : activeTab === 'joined' ? (
            activities?.joined?.length ? (
              <div className="space-y-3">
                {activities.joined.map((activity) => (
                  <ActivityHistoryCard
                    key={activity._id}
                    activity={activity}
                    participationStatus={activity.participationStatus}
                    mode="joined"
                  />
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                No activities joined yet.
              </p>
            )
          ) : connections?.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {connections.map((connection) => (
                <ConnectionHistoryCard key={connection._id} connection={connection} />
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
              No connections yet.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
};

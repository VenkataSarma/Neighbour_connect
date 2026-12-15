import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, MapPin, Users, Clock, ArrowLeft, Check, Pencil, Trash2 } from 'lucide-react';
import {
  useActivity,
  useActivityParticipants,
  useDeleteActivity,
  useJoinActivity,
  useLeaveActivity,
} from '../hooks/useActivities';
import { getErrorMessage } from '../hooks/useProfile';
import { useAuth } from '../store/authStore';
import { ActivityImage } from '../components/ui/ActivityImage';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { ShareActivityButton } from '../components/ui/ShareActivityButton';
import { resolveAssetUrl } from '../lib/api';
import type { Activity } from '../types';

const formatDate = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};

const formatTime = (value?: string): string => {
  if (!value) return '—';
  const [hours, minutes] = value.split(':');
  const hour = parseInt(hours, 10);
  if (Number.isNaN(hour)) return value;
  const ampm = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${minutes} ${ampm}`;
};

export const ActivityDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useActivity(id ?? '');
  const { data: participants = [], isLoading: participantsLoading } = useActivityParticipants(id ?? '');
  const { user } = useAuth();
  const joinMutation = useJoinActivity();
  const leaveMutation = useLeaveActivity();
  const deleteMutation = useDeleteActivity();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const activity = data?.data as Activity | undefined;

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto animate-pulse space-y-6">
        <div className="aspect-video w-full rounded-lg bg-[var(--border)]" />
        <div className="h-8 w-2/3 rounded bg-[var(--border)]" />
        <div className="h-4 w-1/2 rounded bg-[var(--border)]" />
      </div>
    );
  }

  if (isError || !activity) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16 space-y-4">
        <h1 className="text-2xl font-bold text-[var(--text)]">Activity not found</h1>
        <p className="text-[var(--text-secondary)]">This activity may have been removed or is unavailable.</p>
        <Button variant="outline" leftIcon={<ArrowLeft size={16} />} onClick={() => navigate('/activities')}>
          Back to activities
        </Button>
      </div>
    );
  }

  const category = typeof activity.category === 'object' ? activity.category : null;
  const organizerId = (activity.organizer as any)?._id;
  const isOrganizer = !!organizerId && organizerId === user?._id;

  const handleDelete = () => {
    const confirmed = window.confirm(
      `Delete "${activity.title}"? This permanently removes the activity, its participant list and its group chat. This cannot be undone.`
    );
    if (!confirmed) return;

    setDeleteError(null);
    deleteMutation.mutate(activity._id, {
      onSuccess: () => navigate('/activities'),
      onError: (error) => setDeleteError(getErrorMessage(error, 'Could not delete the activity.')),
    });
  };

  const handleJoin = () => {
    setJoinError(null);
    setJoinSuccess(null);
    joinMutation.mutate(
      { activityId: activity._id },
      {
        onSuccess: (response) =>
          setJoinSuccess(response?.message ?? 'You joined this activity.'),
        onError: (error) => setJoinError(getErrorMessage(error, 'Could not join the activity.')),
      }
    );
  };

  const handleLeave = () => {
    setJoinError(null);
    setJoinSuccess(null);
    leaveMutation.mutate(
      { activityId: activity._id },
      {
        onSuccess: (response) => setJoinSuccess(response?.message ?? 'You left this activity.'),
        onError: (error) => setJoinError(getErrorMessage(error, 'Could not leave the activity.')),
      }
    );
  };

  const participationStatus = activity.userParticipationStatus;
  const hasJoined = ['accepted', 'pending', 'completed'].includes(participationStatus ?? '');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <ActivityImage
        image={activity.image}
        title={activity.title}
        category={category ?? { name: activity.categoryName }}
        subcategory={activity.subcategory}
        startTime={activity.startTime}
        className="rounded-lg"
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant={activity.status === 'open' ? 'success' : 'default'}>
              {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
            </Badge>
            <Badge variant="info">{category?.name ?? activity.categoryName}</Badge>
          </div>
          <h1 className="text-3xl font-bold text-[var(--text)]">{activity.title}</h1>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ShareActivityButton activityId={activity._id} title={activity.title} />
          {isOrganizer ? (
            <>
              <Button
                variant="outline"
                leftIcon={<Pencil size={16} />}
                onClick={() => navigate(`/activities/${activity._id}/edit`)}
              >
                Edit Activity
              </Button>
              <Button
                variant="danger"
                loading={deleteMutation.isPending}
                leftIcon={<Trash2 size={16} />}
                onClick={handleDelete}
              >
                Delete Activity
              </Button>
            </>
          ) : hasJoined ? (
            <>
              <Button variant="secondary" disabled leftIcon={<Check size={16} />}>
                {participationStatus === 'pending' ? 'Request Pending' : 'Joined'}
              </Button>
              <Button
                variant="outline"
                loading={leaveMutation.isPending}
                onClick={handleLeave}
              >
                Leave
              </Button>
            </>
          ) : (
            <Button loading={joinMutation.isPending} onClick={handleJoin}>
              {activity.participationType === 'approval' ? 'Request to Join' : 'Join Activity'}
            </Button>
          )}
        </div>
      </div>

      {deleteError && (
        <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-400">
          {deleteError}
        </div>
      )}

      {joinError && (
        <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-400">
          {joinError}
        </div>
      )}

      {joinSuccess && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          {joinSuccess}
        </div>
      )}

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card padding="md">
          <div className="flex items-center gap-3">
            <Calendar className="text-[var(--accent)]" size={20} />
            <div>
              <div className="text-sm text-[var(--text-secondary)]">Date &amp; Time</div>
              <div className="font-medium text-[var(--text)]">
                {formatDate(activity.date)} · {formatTime(activity.startTime)}
              </div>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <MapPin className="text-[var(--accent)]" size={20} />
            <div>
              <div className="text-sm text-[var(--text-secondary)]">Location</div>
              <div className="font-medium text-[var(--text)]">
                {[activity.venue, activity.locality, activity.city].filter(Boolean).join(', ')}
              </div>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <Users className="text-[var(--accent)]" size={20} />
            <div>
              <div className="text-sm text-[var(--text-secondary)]">Participants</div>
              <div className="font-medium text-[var(--text)]">
                {activity.currentParticipants} / {activity.maxParticipants} joined
              </div>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center gap-3">
            <Clock className="text-[var(--accent)]" size={20} />
            <div>
              <div className="text-sm text-[var(--text-secondary)]">Start Time</div>
              <div className="font-medium text-[var(--text)]">{formatTime(activity.startTime)}</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Participants — the organizer is always included. */}
      <Card padding="lg">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="text-[var(--accent)]" size={20} />
            <h2 className="text-xl font-semibold text-[var(--text)]">Participants</h2>
          </div>
          <Badge variant="info">
            {participants.length || Math.max(1, activity.currentParticipants)} joined / {activity.maxParticipants}
          </Badge>
        </div>

        {participantsLoading ? (
          <div className="space-y-2">
            {[1, 2].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-lg bg-[var(--border)]" />
            ))}
          </div>
        ) : participants.length ? (
          <div className="space-y-2">
            {participants.map((participant) => {
              const personId = participant.user?._id;
              const name = participant.user?.fullName || 'User';
              const statusLabel =
                participant.status.charAt(0).toUpperCase() + participant.status.slice(1);

              return (
                <div
                  key={participant._id}
                  className="flex items-center gap-3 rounded-lg border border-[var(--border)] px-4 py-3"
                >
                  <Avatar
                    size="md"
                    src={resolveAssetUrl(participant.profilePhoto)}
                    fallback={name}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {personId ? (
                        <Link
                          to={`/profile/${personId}`}
                          className="truncate font-medium text-[var(--text)] hover:text-[var(--accent)] hover:underline"
                        >
                          {name}
                        </Link>
                      ) : (
                        <span className="truncate font-medium text-[var(--text)]">{name}</span>
                      )}
                      {participant.isOrganizer ? (
                        <Badge variant="success" size="sm">Organizer</Badge>
                      ) : (
                        <Badge
                          variant={participant.status === 'accepted' ? 'info' : 'warning'}
                          size="sm"
                        >
                          {statusLabel}
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-[var(--text-secondary)]">
                      @{participant.user?.username || 'user'}
                      {participant.isOrganizer ? ' · Activity organizer' : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">No participants yet.</p>
        )}
      </Card>

      {/* Description */}
      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text)] mb-4">About This Activity</h2>
          <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
            {activity.description}
          </p>
        </div>

        {activity.meetingPoint && (
          <div className="rounded-lg bg-[var(--accent-light)] px-4 py-3 text-sm text-[var(--text)]">
            <span className="font-medium">Meeting point: </span>
            {activity.meetingPoint}
          </div>
        )}

        {activity.additionalInfo && (
          <div>
            <h3 className="font-semibold text-[var(--text)] mb-2">Additional Information</h3>
            <p className="text-[var(--text-secondary)] whitespace-pre-line">{activity.additionalInfo}</p>
          </div>
        )}

        {activity.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {activity.tags.map((tag) => (
              <Badge key={tag} variant="default" size="sm">{tag}</Badge>
            ))}
          </div>
        )}
      </Card>

      {/* Organizer */}
      <Card padding="lg">
        <h2 className="text-xl font-semibold text-[var(--text)] mb-4">Organized By</h2>
        <div className="flex items-center gap-4">
          <Avatar
            size="lg"
            src={resolveAssetUrl((activity.organizer as any)?.profile?.profilePhoto)}
            fallback={typeof activity.organizer === 'object' ? activity.organizer.fullName : 'Organizer'}
          />
          <div className="flex-1">
            <div className="font-semibold text-[var(--text)]">
              {typeof activity.organizer === 'object' ? activity.organizer.fullName : 'Organizer'}
            </div>
            <div className="text-sm text-[var(--text-secondary)]">
              {typeof activity.organizer === 'object' && activity.organizer.username
                ? `@${activity.organizer.username}`
                : 'Activity organizer'}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

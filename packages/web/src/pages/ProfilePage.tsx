import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  Camera,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Pencil,
  Shield,
  Undo2,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../store/authStore';
import { resolveAssetUrl } from '../lib/api';
import { useStartDirectConversation } from '../hooks/useMessages';
import {
  getErrorMessage,
  useConnectionStatus,
  useProfile,
  useRemoveConnection,
  useRespondToConnectionRequest,
  useSendConnectionRequest,
  useUpdateLocation,
  useUpdateProfile,
  useUpdateProfilePhoto,
  useUserActivities,
  useUserConnections,
} from '../hooks/useProfile';
import type {
  Activity,
  ParticipantStatus,
  Profile,
  ProfileUser,
  UserProfile,
} from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Tabs } from '../components/ui/Tabs';
import { ShareActivityButton } from '../components/ui/ShareActivityButton';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const TIMES = ['morning', 'afternoon', 'evening', 'night'];
const DEFAULT_AVAILABILITY: Record<string, boolean> = {
  monday: false,
  tuesday: false,
  wednesday: false,
  thursday: false,
  friday: false,
  saturday: true,
  sunday: true,
  morning: false,
  afternoon: false,
  evening: true,
  night: false,
};

interface ProfileForm {
  fullName: string;
  username: string;
  bio: string;
  occupation: string;
  dateOfBirth: string;
  city: string;
  locality: string;
  longitude: string;
  latitude: string;
  interests: string;
  hobbies: string;
  skills: string;
  languages: string;
  preferredCategories: string;
  isDiscoverable: boolean;
  profileVisibility: 'public' | 'connections' | 'private';
  availability: Record<string, boolean>;
}

const splitList = (value: string): string[] =>
  value.split(',').map((item) => item.trim()).filter(Boolean);

const toDateInput = (value?: string): string =>
  value ? new Date(value).toISOString().slice(0, 10) : '';

const formatDate = (value?: string | Date): string => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const titleCase = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const buildForm = (profile: Profile): ProfileForm => ({
  fullName: profile.user?.fullName ?? '',
  username: profile.user?.username ?? '',
  bio: profile.bio ?? '',
  occupation: profile.occupation ?? '',
  dateOfBirth: toDateInput(profile.dateOfBirth),
  city: profile.city ?? '',
  locality: profile.locality ?? '',
  longitude: String(profile.location?.coordinates?.[0] ?? 78.4867),
  latitude: String(profile.location?.coordinates?.[1] ?? 17.385),
  interests: (profile.interests ?? []).join(', '),
  hobbies: (profile.hobbies ?? []).join(', '),
  skills: (profile.skills ?? []).join(', '),
  languages: (profile.languages ?? []).join(', '),
  preferredCategories: (profile.preferredCategories ?? []).join(', '),
  isDiscoverable: profile.isDiscoverable ?? true,
  profileVisibility: profile.profileVisibility ?? 'public',
  availability: { ...DEFAULT_AVAILABILITY, ...(profile.availability ?? {}) },
});

const SectionCard = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <Card padding="lg">
    <div className="flex items-center justify-between gap-4 mb-4">
      <h2 className="text-lg font-semibold text-[var(--text)]">{title}</h2>
      {action}
    </div>
    {children}
  </Card>
);

const InfoItem = ({ label, value }: { label: string; value: ReactNode }) => (
  <div>
    <p className="text-xs uppercase tracking-wide text-[var(--text-secondary)] mb-1">{label}</p>
    <div className="text-sm text-[var(--text)]">{value || 'Not added'}</div>
  </div>
);

const ChipGroup = ({ label, items }: { label: string; items: string[] }) => (
  <div>
    <p className="text-sm font-medium text-[var(--text)] mb-2">{label}</p>
    {items.length ? (
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Badge key={item} variant="default">{item}</Badge>
        ))}
      </div>
    ) : (
      <p className="text-sm text-[var(--text-secondary)]">Nothing added yet</p>
    )}
  </div>
);

const ActivityRow = ({
  activity,
  participationStatus,
}: {
  activity: Activity;
  participationStatus?: ParticipantStatus | null;
}) => (
  <div className="relative">
    <Link
      to={`/activities/${activity._id}`}
      className="flex items-center gap-4 p-3 pr-14 -mx-3 rounded-lg hover:bg-[var(--bg)] transition-colors"
    >
      <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
        {activity.date ? new Date(activity.date).getDate() : '—'}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-[var(--text)] truncate">{activity.title}</p>
        <p className="text-sm text-[var(--text-secondary)] truncate">
          {formatDate(activity.date)}
          {activity.startTime ? ` · ${activity.startTime}` : ''}
          {activity.locality ? ` · ${activity.locality}` : ''}
          {activity.city ? `, ${activity.city}` : ''}
        </p>
      </div>
      <div className="hidden sm:flex items-center gap-2">
        {participationStatus && (
          <Badge variant="info" size="sm">{titleCase(participationStatus)}</Badge>
        )}
        <Badge variant={activity.status === 'open' ? 'success' : 'secondary'} size="sm">
          {titleCase(activity.status)}
        </Badge>
      </div>
    </Link>
    <div className="absolute right-0 top-1/2 -translate-y-1/2">
      <ShareActivityButton activityId={activity._id} title={activity.title} compact />
    </div>
  </div>
);

export const ProfilePage = () => {
  const { userId: routeUserId } = useParams();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const targetUserId = routeUserId || user?._id;
  const isOwnProfile = !routeUserId || routeUserId === user?._id;

  const { data: profile, isLoading, isError, refetch } = useProfile(targetUserId);
  const { data: activities } = useUserActivities(targetUserId);
  const { data: connections } = useUserConnections(targetUserId);
  const { data: connectionStatus } = useConnectionStatus(
    !isOwnProfile ? targetUserId : null
  );

  const photoMutation = useUpdateProfilePhoto();
  const updateMutation = useUpdateProfile();
  const locationMutation = useUpdateLocation();
  const connectMutation = useSendConnectionRequest();
  const removeConnectionMutation = useRemoveConnection();
  const respondConnectionMutation = useRespondToConnectionRequest();
  const startConversation = useStartDirectConversation();

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const setField = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const syncAuthUser = (updated: Profile) => {
    if (!user) return;
    updateUser({
      ...user,
      fullName: updated.user?.fullName ?? user.fullName,
      username: updated.user?.username ?? user.username,
      profile: {
        ...(user.profile ?? ({} as UserProfile)),
        ...updated,
        user: updated.user?._id ?? user._id,
      } as UserProfile,
    });
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Please choose an image smaller than 5 MB.' });
      return;
    }

    photoMutation.mutate(file, {
      onSuccess: (result) => {
        if (user) {
          updateUser({
            ...user,
            profile: { ...(user.profile ?? ({} as UserProfile)), profilePhoto: result.profilePhoto } as UserProfile,
          });
        }
        setFeedback({ type: 'success', text: 'Profile photo updated.' });
        void refetch();
      },
      onError: (error) =>
        setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not upload the photo.') }),
    });
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;

    const coordinates: [number, number] = [
      Number(form.longitude) || 78.4867,
      Number(form.latitude) || 17.385,
    ];

    updateMutation.mutate(
      {
        fullName: form.fullName,
        username: form.username,
        bio: form.bio,
        occupation: form.occupation,
        dateOfBirth: form.dateOfBirth || null,
        city: form.city,
        locality: form.locality,
        interests: splitList(form.interests),
        hobbies: splitList(form.hobbies),
        skills: splitList(form.skills),
        languages: splitList(form.languages),
        preferredCategories: splitList(form.preferredCategories),
        availability: form.availability,
        isDiscoverable: form.isDiscoverable,
        profileVisibility: form.profileVisibility,
      },
      {
        onSuccess: (updated) => {
          syncAuthUser(updated);
          locationMutation.mutate(
            { coordinates, city: form.city, locality: form.locality },
            {
              onSuccess: () => {
                setIsEditing(false);
                setFeedback({ type: 'success', text: 'Profile saved.' });
                void refetch();
              },
              onError: () => {
                setIsEditing(false);
                setFeedback({
                  type: 'success',
                  text: 'Profile saved, but the map coordinates could not be updated.',
                });
              },
            }
          );
        },
        onError: (error) =>
          setFeedback({ type: 'error', text: getErrorMessage(error, 'Could not save the profile.') }),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto">
        <Card padding="lg" className="animate-pulse space-y-4">
          <div className="h-32 bg-[var(--border)] rounded-lg" />
          <div className="h-8 w-48 bg-[var(--border)] rounded" />
          <div className="h-4 w-72 bg-[var(--border)] rounded" />
        </Card>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="max-w-5xl mx-auto">
        <Card padding="lg" className="text-center space-y-4">
          <p className="text-[var(--text-secondary)]">This profile could not be loaded.</p>
          <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
        </Card>
      </div>
    );
  }

  const shownUser: ProfileUser = profile.user ?? {
    _id: targetUserId ?? '',
    fullName: 'User',
    username: 'user',
  };
  const initials = shownUser.fullName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const coords = profile.location?.coordinates ?? [78.4867, 17.385];
  const mapsUrl = `https://www.google.com/maps?q=${coords[1]},${coords[0]}`;
  const activeDays = DAYS.filter((day) => profile.availability?.[day]);
  const activeTimes = TIMES.filter((time) => profile.availability?.[time]);
  const status = connectionStatus?.status ?? 'none';
  const isRequester = connectionStatus?.isRequester ?? false;
  const connectionId = connectionStatus?.connectionId;

  const handleMessage = () => {
    if (!targetUserId || isOwnProfile) return;
    setFeedback(null);
    startConversation.mutate(targetUserId, {
      onSuccess: (conversation) => navigate(`/messages/${conversation._id}`),
      onError: (error) =>
        setFeedback({
          type: 'error',
          text: getErrorMessage(error, 'Could not open the conversation.'),
        }),
    });
  };

  const handleRemoveConnection = () => {
    if (!connectionId) return;
    removeConnectionMutation.mutate(connectionId, {
      onSuccess: () => setFeedback({ type: 'success', text: 'Connection updated.' }),
      onError: (error) =>
        setFeedback({
          type: 'error',
          text: getErrorMessage(error, 'Could not update the connection.'),
        }),
    });
  };

  const handleRespondConnection = (action: 'accept' | 'reject') => {
    if (!connectionId) return;
    respondConnectionMutation.mutate(
      { connectionId, action },
      {
        onSuccess: () =>
          setFeedback({
            type: 'success',
            text: action === 'accept' ? 'Connection accepted.' : 'Request declined.',
          }),
        onError: (error) =>
          setFeedback({
            type: 'error',
            text: getErrorMessage(error, 'Could not update the request.'),
          }),
      }
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <Card padding="lg" className="overflow-visible">
        <div className="h-24 -mt-6 -mx-6 mb-0 rounded-t-lg bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600" />
        <div className="flex flex-col md:flex-row gap-6 -mt-12">
          <div className="relative w-fit">
            <div className="w-28 h-28 md:w-32 md:h-32 rounded-full ring-4 ring-[var(--card)] overflow-hidden flex items-center justify-center bg-[var(--accent-light)] text-[var(--accent)] text-3xl font-bold">
              {profile.profilePhoto ? (
                <img
                  src={resolveAssetUrl(profile.profilePhoto)}
                  alt={`${shownUser.fullName}'s profile photo`}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            {isOwnProfile && (
              <>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={photoMutation.isPending}
                  title="Change profile photo"
                  className="absolute bottom-1 right-1 p-2 rounded-full bg-[var(--accent)] text-white shadow-md hover:opacity-90 disabled:opacity-50"
                >
                  <Camera size={16} />
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </>
            )}
          </div>

          <div className="flex-1 pt-3 md:pt-14">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[var(--text)]">{shownUser.fullName}</h1>
                <p className="text-[var(--text-secondary)]">@{shownUser.username}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {isOwnProfile ? (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil size={15} />}
                    onClick={() => {
                      setForm(buildForm(profile));
                      setIsEditing(true);
                    }}
                  >
                    Edit profile
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<MessageCircle size={15} />}
                      loading={startConversation.isPending}
                      onClick={handleMessage}
                    >
                      {status === 'accepted' ? 'Message' : 'Message request'}
                    </Button>
                    {status === 'none' && (
                      <Button
                        size="sm"
                        leftIcon={<UserPlus size={15} />}
                        loading={connectMutation.isPending}
                        onClick={() =>
                          targetUserId &&
                          connectMutation.mutate(targetUserId, {
                            onError: (error) =>
                              setFeedback({
                                type: 'error',
                                text: getErrorMessage(error, 'Could not send the connection request.'),
                              }),
                          })
                        }
                      >
                        Connect
                      </Button>
                    )}

                    {status === 'pending' && isRequester && (
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Undo2 size={15} />}
                        loading={removeConnectionMutation.isPending}
                        onClick={handleRemoveConnection}
                      >
                        Withdraw request
                      </Button>
                    )}

                    {status === 'pending' && !isRequester && (
                      <>
                        <Button
                          size="sm"
                          leftIcon={<Check size={15} />}
                          loading={respondConnectionMutation.isPending}
                          onClick={() => handleRespondConnection('accept')}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={respondConnectionMutation.isPending}
                          onClick={() => handleRespondConnection('reject')}
                        >
                          Decline
                        </Button>
                      </>
                    )}

                    {status === 'accepted' && (
                      <>
                        <Badge variant="success">
                          <Check size={13} className="mr-1" /> Connected
                        </Badge>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<UserMinus size={15} />}
                          loading={removeConnectionMutation.isPending}
                          onClick={handleRemoveConnection}
                        >
                          Unconnect
                        </Button>
                      </>
                    )}

                    {status === 'rejected' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Undo2 size={15} />}
                        loading={removeConnectionMutation.isPending}
                        onClick={handleRemoveConnection}
                      >
                        Remove
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-3">
              {profile.occupation && (
                <Badge variant="secondary"><Briefcase size={12} className="mr-1" />{profile.occupation}</Badge>
              )}
              {profile.reputation > 0 && (
                <Badge variant="success">★ {profile.reputation} reputation</Badge>
              )}
              <Badge variant="secondary"><Shield size={12} className="mr-1" />{titleCase(profile.profileVisibility ?? 'public')}</Badge>
            </div>

            <p className="text-[var(--text-secondary)] mt-4 whitespace-pre-wrap">
              {profile.bio || 'No bio added yet.'}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-sm text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <MapPin size={15} />
                {profile.city || 'Hyderabad'}{profile.locality ? `, ${profile.locality}` : ''}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays size={15} />
                Joined {formatDate(profile.createdAt)}
              </span>
              {profile.dateOfBirth && (
                <span className="flex items-center gap-1.5">
                  <Clock size={15} />
                  Born {formatDate(profile.dateOfBirth)}
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-green-300 text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20'
              : 'border-red-300 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Activities created', value: profile.activitiesCreated ?? 0, tab: 'created' as const },
          { label: 'Activities joined', value: profile.activitiesJoined ?? 0, tab: 'joined' as const },
          { label: 'Connections', value: profile.connectionsCount ?? 0, tab: 'connections' as const },
          { label: 'Reputation', value: profile.reputation ?? 0, tab: null },
        ].map((stat) => {
          const card = (
            <Card
              padding="md"
              className={`text-center ${stat.tab ? 'transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-light)]' : ''}`}
            >
              <div className="text-2xl font-bold text-[var(--accent)]">{stat.value}</div>
              <div className="text-xs text-[var(--text-secondary)]">{stat.label}</div>
              {stat.tab && (
                <div className="mt-1 text-[10px] font-medium text-[var(--accent)]">View history →</div>
              )}
            </Card>
          );

          return stat.tab ? (
            <Link key={stat.label} to={`/history/${targetUserId}?tab=${stat.tab}`} className="block">
              {card}
            </Link>
          ) : (
            <div key={stat.label}>{card}</div>
          );
        })}
      </div>

      {/* About + details */}
      <SectionCard title="About & details">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <InfoItem label="Occupation" value={profile.occupation} />
          <InfoItem label="Languages" value={(profile.languages ?? []).join(', ')} />
          <InfoItem label="Preferred categories" value={(profile.preferredCategories ?? []).join(', ')} />
          <InfoItem label="Discoverable" value={profile.isDiscoverable ? 'Yes' : 'No'} />
        </div>
      </SectionCard>

      {/* Interests / skills */}
      <SectionCard
        title="Interests & skills"
        action={
          isOwnProfile && (
            <Button variant="ghost" size="sm" onClick={() => { setForm(buildForm(profile)); setIsEditing(true); }}>
              Edit
            </Button>
          )
        }
      >
        <div className="grid md:grid-cols-2 gap-6">
          <ChipGroup label="Interests" items={profile.interests ?? []} />
          <ChipGroup label="Hobbies" items={profile.hobbies ?? []} />
          <ChipGroup label="Skills" items={profile.skills ?? []} />
          <ChipGroup label="Languages" items={profile.languages ?? []} />
        </div>
      </SectionCard>

      {/* Availability */}
      <SectionCard title="Availability">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => (
              <Badge
                key={day}
                variant={profile.availability?.[day] ? 'success' : 'secondary'}
                size="sm"
              >
                {titleCase(day)}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {TIMES.map((time) => (
              <Badge
                key={time}
                variant={profile.availability?.[time] ? 'info' : 'secondary'}
                size="sm"
              >
                {titleCase(time)}
              </Badge>
            ))}
          </div>
          {!activeDays.length && !activeTimes.length && (
            <p className="text-sm text-[var(--text-secondary)]">Availability not set.</p>
          )}
        </div>
      </SectionCard>

      {/* Location */}
      <SectionCard
        title="Location"
        action={
          <Button
            variant="ghost"
            size="sm"
            rightIcon={<ExternalLink size={14} />}
            onClick={() => window.open(mapsUrl, '_blank', 'noopener,noreferrer')}
          >
            Open in Maps
          </Button>
        }
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-[var(--accent-light)] text-[var(--accent)]">
            <MapPin size={20} />
          </div>
          <div className="space-y-1">
            <p className="font-medium text-[var(--text)]">
              {profile.locality || 'Locality not set'}{profile.city ? `, ${profile.city}` : ''}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Coordinates: {coords[1].toFixed(4)}° N, {coords[0].toFixed(4)}° E
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Your approximate location helps people find activities near you.
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Activities */}
      <SectionCard
        title="Activities"
        action={<Button variant="ghost" size="sm" onClick={() => navigate('/activities')}>Find activities</Button>}
      >
        <Tabs
          tabs={[
            {
              id: 'hosting',
              label: `Hosting (${activities?.organized?.length ?? 0})`,
              content: activities?.organized?.length ? (
                <div className="divide-y divide-[var(--border)]">
                  {activities.organized.map((activity) => (
                    <ActivityRow key={activity._id} activity={activity} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] py-4">No activities hosted yet.</p>
              ),
            },
            {
              id: 'joined',
              label: `Joined (${activities?.joined?.length ?? 0})`,
              content: activities?.joined?.length ? (
                <div className="divide-y divide-[var(--border)]">
                  {activities.joined.map((activity) => (
                    <ActivityRow
                      key={activity._id}
                      activity={activity}
                      participationStatus={activity.participationStatus}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] py-4">No activities joined yet.</p>
              ),
            },
          ]}
        />
      </SectionCard>

      {/* People */}
      <SectionCard
        title={`Connections (${connections?.length ?? profile.connectionsCount ?? 0})`}
        action={<Button variant="ghost" size="sm" onClick={() => navigate('/people')}>Discover people</Button>}
      >
        {connections?.length ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {connections.map((connection) => (
              <Link
                key={connection._id}
                to={`/profile/${connection.user?._id}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-[var(--bg)] transition-colors"
              >
                <Avatar
                  src={resolveAssetUrl(connection.profilePhoto)}
                  fallback={connection.user?.fullName}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text)] truncate">
                    {connection.user?.fullName ?? 'User'}
                  </p>
                  <p className="text-sm text-[var(--text-secondary)] truncate">
                    @{connection.user?.username ?? 'user'} · Connected {formatDate(connection.connectedAt)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
            <Users size={18} />
            No connections yet.
          </div>
        )}
      </SectionCard>

      {/* Edit modal */}
      <Modal
        isOpen={isEditing && !!form}
        onClose={() => setIsEditing(false)}
        title="Edit profile"
        size="lg"
      >
        {form && (
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <Input
                label="Full name"
                value={form.fullName}
                onChange={(event) => setField('fullName', event.target.value)}
                required
              />
              <Input
                label="Username"
                value={form.username}
                onChange={(event) => setField('username', event.target.value)}
                required
              />
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Bio</label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={form.bio}
                  onChange={(event) => setField('bio', event.target.value)}
                  placeholder="Tell people about yourself..."
                  className="w-full px-4 py-2.5 bg-[var(--card)] border border-[var(--border)] rounded-lg text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] resize-none"
                />
                <p className="text-xs text-[var(--text-secondary)] mt-1">{form.bio.length}/300</p>
              </div>
              <Input
                label="Occupation"
                value={form.occupation}
                onChange={(event) => setField('occupation', event.target.value)}
                placeholder="Software engineer"
              />
              <Input
                label="Date of birth"
                type="date"
                value={form.dateOfBirth}
                onChange={(event) => setField('dateOfBirth', event.target.value)}
              />
            </div>

            <div>
              <h3 className="font-medium text-[var(--text)] mb-3">Location</h3>
              <div className="grid md:grid-cols-4 gap-4">
                <Input label="City" value={form.city} onChange={(event) => setField('city', event.target.value)} />
                <Input label="Locality" value={form.locality} onChange={(event) => setField('locality', event.target.value)} />
                <Input
                  label="Longitude"
                  value={form.longitude}
                  onChange={(event) => setField('longitude', event.target.value)}
                  hint="e.g. 78.4867"
                />
                <Input
                  label="Latitude"
                  value={form.latitude}
                  onChange={(event) => setField('latitude', event.target.value)}
                  hint="e.g. 17.3850"
                />
              </div>
            </div>

            <div>
              <h3 className="font-medium text-[var(--text)] mb-3">Interests & skills</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <Input label="Interests (comma separated)" value={form.interests} onChange={(event) => setField('interests', event.target.value)} />
                <Input label="Hobbies (comma separated)" value={form.hobbies} onChange={(event) => setField('hobbies', event.target.value)} />
                <Input label="Skills (comma separated)" value={form.skills} onChange={(event) => setField('skills', event.target.value)} />
                <Input label="Languages (comma separated)" value={form.languages} onChange={(event) => setField('languages', event.target.value)} />
                <Input label="Preferred categories" value={form.preferredCategories} onChange={(event) => setField('preferredCategories', event.target.value)} />
              </div>
            </div>

            <div>
              <h3 className="font-medium text-[var(--text)] mb-3">Availability</h3>
              <p className="text-xs text-[var(--text-secondary)] mb-2">Days</p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setField('availability', { ...form.availability, [day]: !form.availability[day] })}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      form.availability[day]
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {titleCase(day)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-4 mb-2">Times</p>
              <div className="flex flex-wrap gap-2">
                {TIMES.map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setField('availability', { ...form.availability, [time]: !form.availability[time] })}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      form.availability[time]
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {titleCase(time)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-[var(--text)] mb-3">Privacy</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <label className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border)]">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-[var(--accent)]"
                    checked={form.isDiscoverable}
                    onChange={(event) => setField('isDiscoverable', event.target.checked)}
                  />
                  <span className="text-sm text-[var(--text)]">Show my profile in Discover People</span>
                </label>
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Profile visibility</label>
                  <select
                    value={form.profileVisibility}
                    onChange={(event) =>
                      setField('profileVisibility', event.target.value as ProfileForm['profileVisibility'])
                    }
                    className="w-full px-4 py-2.5 bg-[var(--card)] border border-[var(--border)] rounded-lg text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  >
                    <option value="public">Public</option>
                    <option value="connections">Connections only</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={updateMutation.isPending || locationMutation.isPending}
              >
                Save changes
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

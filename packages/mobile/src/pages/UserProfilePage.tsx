import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import {
  Briefcase,
  CalendarDays,
  Check,
  MapPin,
  MessageCircle,
  Shield,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { ShareActivityButton } from '../components/share/ShareActivityButton';
import {
  useConnectionStatus,
  useProfile,
  useRemoveConnection,
  useRespondToConnectionRequest,
  useSendConnectionRequest,
  useUserActivities,
  useUserConnections,
} from '../hooks/useProfile';
import { useStartDirectConversation } from '../hooks/useMessages';
import { getErrorMessage } from '../lib/errors';
import { formatDate, formatShortDate, titleCase } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import type { Activity, ParticipantStatus } from '../types';

type Props = StackScreenProps<RootStackParamList, 'UserProfile'>;

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const TIMES = ['morning', 'afternoon', 'evening', 'night'];

const ActivityRow = ({
  activity,
  onPress,
  joined,
}: {
  activity: Activity & { participationStatus?: ParticipantStatus | null };
  onPress: () => void;
  joined?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    className="flex-row items-center py-2.5 border-b border-slate-100 last:border-0"
  >
    <View className="w-11 h-11 rounded-xl bg-sky-50 items-center justify-center mr-3">
      <Text className="text-base font-bold text-sky-700 leading-none">
        {activity.date ? new Date(activity.date).getDate() : '—'}
      </Text>
      <Text className="text-[9px] uppercase text-sky-600 mt-0.5">
        {activity.date
          ? new Date(activity.date).toLocaleDateString('en-US', { month: 'short' })
          : ''}
      </Text>
    </View>
    <View className="flex-1">
      <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
        {activity.title}
      </Text>
      <Text className="text-xs text-slate-500" numberOfLines={1}>
        {formatShortDate(activity.date)}
        {activity.locality ? ` · ${activity.locality}` : ''}
      </Text>
    </View>
    <ShareActivityButton
      activityId={activity._id}
      title={activity.title}
      compact
      className="ml-2 mr-2"
    />
    {joined && activity.participationStatus ? (
      <Badge variant="info">{titleCase(activity.participationStatus)}</Badge>
    ) : (
      <Badge variant={activity.status === 'open' ? 'success' : 'secondary'}>
        {titleCase(activity.status)}
      </Badge>
    )}
  </Pressable>
);

const ChipSection = ({ title, items }: { title: string; items: string[] }) => (
  <View className="mb-3">
    <Text className="text-sm font-semibold text-slate-700 mb-1.5">{title}</Text>
    {items.length ? (
      <View className="flex-row flex-wrap">
        {items.map((item) => (
          <Badge key={item} className="mr-1.5 mb-1.5">
            {item}
          </Badge>
        ))}
      </View>
    ) : (
      <Text className="text-sm text-slate-500">Nothing added yet</Text>
    )}
  </View>
);

export const UserProfilePage = ({ route, navigation }: Props) => {
  const { userId } = route.params;
  const profileQuery = useProfile(userId);
  const activitiesQuery = useUserActivities(userId);
  const connectionsQuery = useUserConnections(userId);
  const statusQuery = useConnectionStatus(userId);

  const connectMutation = useSendConnectionRequest();
  const removeMutation = useRemoveConnection();
  const respondMutation = useRespondToConnectionRequest();
  const startChat = useStartDirectConversation();

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const profile = profileQuery.data;
  const activities = activitiesQuery.data;
  const connections = connectionsQuery.data ?? [];

  const status = (statusQuery.data?.status ?? 'none') as
    | 'none'
    | 'pending'
    | 'accepted'
    | 'rejected'
    | 'blocked';
  const isRequester = statusQuery.data?.isRequester ?? false;
  const connectionId = statusQuery.data?.connectionId;

  const refresh = () => {
    void profileQuery.refetch();
    void activitiesQuery.refetch();
    void connectionsQuery.refetch();
    void statusQuery.refetch();
  };

  const reportError = (error: unknown, fallback: string) =>
    setFeedback({ type: 'error', text: getErrorMessage(error, fallback) });

  const handleMessage = () => {
    setFeedback(null);
    startChat.mutate(userId, {
      onSuccess: (conversation) =>
        navigation.navigate('Chat', { conversationId: conversation._id }),
      onError: (error) => reportError(error, 'Could not open the conversation.'),
    });
  };

  const handleConnect = () => {
    setFeedback(null);
    connectMutation.mutate(userId, {
      onSuccess: () => setFeedback({ type: 'success', text: 'Connection request sent.' }),
      onError: (error) => reportError(error, 'Could not send the connection request.'),
    });
  };

  const handleRemove = () => {
    if (!connectionId) return;
    setFeedback(null);
    removeMutation.mutate(connectionId, {
      onSuccess: () => setFeedback({ type: 'success', text: 'Connection updated.' }),
      onError: (error) => reportError(error, 'Could not update the connection.'),
    });
  };

  const handleRespond = (action: 'accept' | 'reject') => {
    if (!connectionId) return;
    setFeedback(null);
    respondMutation.mutate(
      { connectionId, action },
      {
        onSuccess: () =>
          setFeedback({
            type: 'success',
            text: action === 'accept' ? 'Connection accepted.' : 'Request declined.',
          }),
        onError: (error) => reportError(error, 'Could not update the request.'),
      }
    );
  };

  if (profileQuery.isLoading) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <LoadingState label="Loading profile…" />
      </Screen>
    );
  }

  if (profileQuery.isError || !profile) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <ErrorState
          message="This profile may be private, removed or unavailable."
          onRetry={() => void profileQuery.refetch()}
        />
      </Screen>
    );
  }

  const coords = profile.location?.coordinates ?? [78.4867, 17.385];
  const activeDays = DAYS.filter((day) => profile.availability?.[day]);
  const activeTimes = TIMES.filter((time) => profile.availability?.[time]);
  const busy =
    connectMutation.isPending || removeMutation.isPending || respondMutation.isPending;

  return (
    <Screen scroll refreshing={profileQuery.isRefetching} onRefresh={refresh}>
      <ScreenHeader title="Profile" subtitle={`@${profile.user?.username ?? 'user'}`} />

      {feedback ? (
        <View
          className={`rounded-xl px-4 py-3 mb-3 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <Text
            className={`text-sm ${
              feedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {feedback.text}
          </Text>
        </View>
      ) : null}

      <Card className="mb-4">
        <View className="items-center">
          <Avatar src={profile.profilePhoto} name={profile.user?.fullName} size="xxl" />
          <Text className="text-xl font-bold text-slate-900 mt-3" numberOfLines={1}>
            {profile.user?.fullName ?? 'Neighbour'}
          </Text>
          <Text className="text-sm text-slate-500">@{profile.user?.username ?? 'user'}</Text>

          <View className="flex-row flex-wrap justify-center mt-2">
            {profile.occupation ? (
              <Badge variant="secondary" className="mr-1.5 mb-1">
                <Briefcase size={10} color="#475569" /> {profile.occupation}
              </Badge>
            ) : null}
            <Badge variant="secondary" className="mr-1.5 mb-1">
              <Shield size={10} color="#475569" /> {titleCase(profile.profileVisibility ?? 'public')}
            </Badge>
            {profile.reputation > 0 ? (
              <Badge variant="success" className="mb-1">
                ★ {profile.reputation} reputation
              </Badge>
            ) : null}
          </View>

          <Text className="text-sm text-slate-600 text-center mt-3 leading-5">
            {profile.bio || 'No bio added yet.'}
          </Text>

          <View className="flex-row flex-wrap justify-center items-center mt-3">
            <View className="flex-row items-center mr-4 mb-1">
              <MapPin size={14} color="#64748b" />
              <Text className="text-xs text-slate-500 ml-1">
                {profile.locality || 'Locality not set'}
                {profile.city ? `, ${profile.city}` : ''}
              </Text>
            </View>
            <View className="flex-row items-center mb-1">
              <CalendarDays size={14} color="#64748b" />
              <Text className="text-xs text-slate-500 ml-1">
                Joined {formatDate(profile.createdAt)}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row flex-wrap mt-4">
          <Button
            title={status === 'accepted' ? 'Message' : 'Message request'}
            variant="outline"
            size="sm"
            onPress={handleMessage}
            loading={startChat.isPending}
            icon={<MessageCircle size={14} color="#0f172a" />}
            className="flex-1 mr-2 mb-2"
          />
          {status === 'none' ? (
            <Button
              title="Connect"
              size="sm"
              onPress={handleConnect}
              loading={connectMutation.isPending}
              icon={<UserPlus size={14} color="#ffffff" />}
              className="flex-1 mb-2"
            />
          ) : null}
          {status === 'pending' && isRequester ? (
            <Button
              title="Withdraw request"
              variant="secondary"
              size="sm"
              onPress={handleRemove}
              loading={removeMutation.isPending}
              className="flex-1 mb-2"
            />
          ) : null}
          {status === 'pending' && !isRequester ? (
            <>
              <Button
                title="Accept"
                size="sm"
                onPress={() => handleRespond('accept')}
                loading={respondMutation.isPending}
                icon={<Check size={14} color="#ffffff" />}
                className="flex-1 mr-2 mb-2"
              />
              <Button
                title="Decline"
                variant="outline"
                size="sm"
                onPress={() => handleRespond('reject')}
                disabled={busy}
                className="flex-1 mb-2"
              />
            </>
          ) : null}
          {status === 'accepted' ? (
            <View className="flex-1 mb-2">
              <Button
                title="Unconnect"
                variant="secondary"
                size="sm"
                onPress={handleRemove}
                loading={removeMutation.isPending}
                icon={<UserMinus size={14} color="#0f172a" />}
                fullWidth
              />
            </View>
          ) : null}
          {status === 'rejected' || status === 'blocked' ? (
            <Button
              title="Clear request"
              variant="secondary"
              size="sm"
              onPress={handleRemove}
              loading={removeMutation.isPending}
              className="flex-1 mb-2"
            />
          ) : null}
        </View>

        {status === 'accepted' ? (
          <View className="flex-row items-center justify-center mt-1">
            <Check size={12} color="#059669" />
            <Text className="text-xs text-emerald-600 ml-1">Connected</Text>
          </View>
        ) : null}
      </Card>

      <View className="flex-row -mx-1 mb-5">
        {[
          { label: 'Created', value: profile.activitiesCreated ?? 0, tab: 'created' as const },
          { label: 'Joined', value: profile.activitiesJoined ?? 0, tab: 'joined' as const },
          { label: 'Connections', value: profile.connectionsCount ?? 0, tab: 'connections' as const },
          { label: 'Reputation', value: profile.reputation ?? 0, tab: null },
        ].map((stat) => (
          <Pressable
            key={stat.label}
            disabled={!stat.tab}
            onPress={() => {
              if (stat.tab) navigation.navigate('History', { userId, tab: stat.tab });
            }}
            className="flex-1 mx-1"
          >
            <Card className="items-center py-3">
              <Text className="text-xl font-bold text-sky-600">{stat.value}</Text>
              <Text className="text-[10px] text-slate-500 text-center mt-0.5">{stat.label}</Text>
              {stat.tab ? (
                <Text className="text-[10px] text-sky-600 mt-0.5">View</Text>
              ) : null}
            </Card>
          </Pressable>
        ))}
      </View>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">About & details</Text>
        <View className="flex-row flex-wrap">
          <View className="w-1/2 mb-3 pr-2">
            <Text className="text-[10px] uppercase tracking-wide text-slate-400 mb-1">
              Occupation
            </Text>
            <Text className="text-sm text-slate-800">{profile.occupation || 'Not added'}</Text>
          </View>
          <View className="w-1/2 mb-3 pl-2">
            <Text className="text-[10px] uppercase tracking-wide text-slate-400 mb-1">
              Languages
            </Text>
            <Text className="text-sm text-slate-800">
              {(profile.languages ?? []).join(', ') || 'Not added'}
            </Text>
          </View>
          <View className="w-1/2 mb-3 pr-2">
            <Text className="text-[10px] uppercase tracking-wide text-slate-400 mb-1">
              Preferred categories
            </Text>
            <Text className="text-sm text-slate-800">
              {(profile.preferredCategories ?? []).join(', ') || 'Not added'}
            </Text>
          </View>
          <View className="w-1/2 mb-3 pl-2">
            <Text className="text-[10px] uppercase tracking-wide text-slate-400 mb-1">
              Discoverable
            </Text>
            <Text className="text-sm text-slate-800">{profile.isDiscoverable ? 'Yes' : 'No'}</Text>
          </View>
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Interests & skills</Text>
        <ChipSection title="Interests" items={profile.interests ?? []} />
        <ChipSection title="Hobbies" items={profile.hobbies ?? []} />
        <ChipSection title="Skills" items={profile.skills ?? []} />
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Availability</Text>
        <View className="flex-row flex-wrap mb-2">
          {DAYS.map((day) => (
            <Badge
              key={day}
              variant={profile.availability?.[day] ? 'success' : 'secondary'}
              className="mr-1.5 mb-1.5"
            >
              {titleCase(day)}
            </Badge>
          ))}
        </View>
        <View className="flex-row flex-wrap">
          {TIMES.map((time) => (
            <Badge
              key={time}
              variant={profile.availability?.[time] ? 'info' : 'secondary'}
              className="mr-1.5 mb-1.5"
            >
              {titleCase(time)}
            </Badge>
          ))}
        </View>
        {!activeDays.length && !activeTimes.length ? (
          <Text className="text-sm text-slate-500 mt-1">Availability not set.</Text>
        ) : null}
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-3">Location</Text>
        <View className="flex-row items-start">
          <View className="w-9 h-9 rounded-full bg-sky-50 items-center justify-center mr-3">
            <MapPin size={17} color="#0284c7" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-semibold text-slate-900">
              {profile.locality || 'Locality not set'}
              {profile.city ? `, ${profile.city}` : ''}
            </Text>
            <Text className="text-xs text-slate-500 mt-1">
              {coords[1].toFixed(4)}° N, {coords[0].toFixed(4)}° E
            </Text>
          </View>
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="text-base font-bold text-slate-900 mb-2">Activities</Text>
        {activitiesQuery.isLoading ? (
          <Text className="text-sm text-slate-500 py-2">Loading activities…</Text>
        ) : (activities?.organized?.length ?? 0) + (activities?.joined?.length ?? 0) === 0 ? (
          <Text className="text-sm text-slate-500 py-2">No activities yet.</Text>
        ) : (
          <>
            {(activities?.organized ?? []).slice(0, 4).map((activity) => (
              <ActivityRow
                key={activity._id}
                activity={activity}
                onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
              />
            ))}
            {(activities?.joined ?? []).slice(0, 4).map((activity) => (
              <ActivityRow
                key={activity._id}
                activity={activity}
                joined
                onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
              />
            ))}
          </>
        )}
      </Card>

      <Card className="mb-8">
        <Text className="text-base font-bold text-slate-900 mb-2">
          Connections ({connections.length || profile.connectionsCount || 0})
        </Text>
        {connectionsQuery.isLoading ? (
          <Text className="text-sm text-slate-500 py-2">Loading connections…</Text>
        ) : connections.length === 0 ? (
          <View className="flex-row items-center py-2">
            <Users size={17} color="#64748b" />
            <Text className="text-sm text-slate-500 ml-2">No connections yet.</Text>
          </View>
        ) : (
          connections.slice(0, 8).map((connection) => (
            <Pressable
              key={connection._id}
              onPress={() => {
                if (connection.user?._id) {
                  navigation.navigate('UserProfile', { userId: connection.user._id });
                }
              }}
              className="flex-row items-center py-2.5 border-b border-slate-100 last:border-0"
            >
              <Avatar src={connection.profilePhoto} name={connection.user?.fullName} size="sm" />
              <View className="flex-1 ml-3">
                <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
                  {connection.user?.fullName ?? 'User'}
                </Text>
                <Text className="text-xs text-slate-500" numberOfLines={1}>
                  @{connection.user?.username ?? 'user'}
                </Text>
              </View>
            </Pressable>
          ))
        )}
      </Card>
    </Screen>
  );
};

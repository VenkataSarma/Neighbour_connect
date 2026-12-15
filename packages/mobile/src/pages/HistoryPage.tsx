import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import { CalendarDays, CheckCircle2, Clock, MapPin, UsersRound } from 'lucide-react-native';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { PillTabs } from '../components/ui/Controls';
import { Screen } from '../components/ui/Screen';
import { ScreenHeader } from '../components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { ShareActivityButton } from '../components/share/ShareActivityButton';
import { useProfile, useUserActivities, useUserConnections } from '../hooks/useProfile';
import { formatDate, formatTime, titleCase } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../store/authStore';
import type { Activity, ParticipantStatus, ProfileConnection } from '../types';

type Props = StackScreenProps<RootStackParamList, 'History'>;
type HistoryTab = 'created' | 'joined' | 'connections';

const ActivityHistoryCard = ({
  activity,
  participationStatus,
  mode,
  onPress,
}: {
  activity: Activity;
  participationStatus?: ParticipantStatus | null;
  mode: 'created' | 'joined';
  onPress: () => void;
}) => {
  const date = activity.date ? new Date(activity.date) : null;
  const validDate = date && !Number.isNaN(date.getTime());

  return (
    <Pressable onPress={onPress} className="mb-3">
      <Card className="flex-row">
        <View className="w-14 h-14 rounded-xl bg-sky-50 items-center justify-center mr-3">
          <Text className="text-xl font-bold text-sky-700 leading-none">
            {validDate ? date!.getDate() : '—'}
          </Text>
          <Text className="text-[10px] uppercase text-sky-600 mt-0.5">
            {validDate ? date!.toLocaleDateString('en-US', { month: 'short' }) : ''}
          </Text>
        </View>
        <View className="flex-1">
          <View className="flex-row items-start justify-between">
            <Text className="text-sm font-bold text-slate-900 flex-1 mr-2" numberOfLines={2}>
              {activity.title}
            </Text>
            {participationStatus ? (
              <Badge variant="info">{titleCase(participationStatus)}</Badge>
            ) : (
              <Badge variant={activity.status === 'open' ? 'success' : 'secondary'}>
                {titleCase(activity.status)}
              </Badge>
            )}
          </View>
          <Text className="text-xs text-slate-500 mt-1" numberOfLines={2}>
            {activity.description}
          </Text>
          <View className="flex-row flex-wrap items-center mt-2">
            <View className="flex-row items-center mr-3 mb-1">
              <CalendarDays size={13} color="#64748b" />
              <Text className="text-[11px] text-slate-500 ml-1">{formatDate(activity.date)}</Text>
            </View>
            {activity.startTime ? (
              <View className="flex-row items-center mr-3 mb-1">
                <Clock size={13} color="#64748b" />
                <Text className="text-[11px] text-slate-500 ml-1">
                  {formatTime(activity.startTime)}
                  {activity.endTime ? ` – ${formatTime(activity.endTime)}` : ''}
                </Text>
              </View>
            ) : null}
            <View className="flex-row items-center mr-3 mb-1">
              <MapPin size={13} color="#64748b" />
              <Text className="text-[11px] text-slate-500 ml-1">
                {[activity.locality, activity.city].filter(Boolean).join(', ') ||
                  'Location not set'}
              </Text>
            </View>
            <View className="flex-row items-center mb-1">
              <UsersRound size={13} color="#64748b" />
              <Text className="text-[11px] text-slate-500 ml-1">
                {activity.currentParticipants}/{activity.maxParticipants} participants
              </Text>
            </View>
          </View>
          <View className="flex-row items-center mt-2">
            <Badge variant="default">
              {mode === 'created' ? 'Organized by you' : 'You participated'}
            </Badge>
            <View className="flex-row items-center ml-auto">
              <ShareActivityButton
                activityId={activity._id}
                title={activity.title}
                compact
                className="mr-2"
              />
              <Text className="text-[11px] text-sky-600">View details →</Text>
            </View>
          </View>
        </View>
      </Card>
    </Pressable>
  );
};

const ConnectionHistoryCard = ({
  connection,
  onPress,
}: {
  connection: ProfileConnection;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} className="mb-2">
    <Card className="flex-row items-center">
      <Avatar src={connection.profilePhoto} name={connection.user?.fullName} size="lg" />
      <View className="flex-1 ml-3">
        <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
          {connection.user?.fullName ?? 'User'}
        </Text>
        <Text className="text-xs text-slate-500" numberOfLines={1}>
          @{connection.user?.username ?? 'user'} · Connected {formatDate(connection.connectedAt)}
        </Text>
      </View>
      <Badge variant="success">Connected</Badge>
    </Card>
  </Pressable>
);

export const HistoryPage = ({ route, navigation }: Props) => {
  const { user } = useAuth();
  const userId = route.params.userId || user?._id;
  const [tab, setTab] = useState<HistoryTab>(route.params.tab ?? 'created');

  const profileQuery = useProfile(userId);
  const activitiesQuery = useUserActivities(userId);
  const connectionsQuery = useUserConnections(userId);

  const activities = activitiesQuery.data;
  const connections = connectionsQuery.data ?? [];
  const profile = profileQuery.data;

  const counts: Record<HistoryTab, number> = {
    created: activities?.organized?.length ?? 0,
    joined: activities?.joined?.length ?? 0,
    connections: connections.length,
  };

  const isOwn = userId === user?._id;
  const profileName = profile?.user?.fullName
    ? isOwn
      ? 'Your'
      : `${profile.user.fullName}'s`
    : 'This user’s';

  const loading =
    profileQuery.isLoading || activitiesQuery.isLoading || connectionsQuery.isLoading;
  const isError = profileQuery.isError || activitiesQuery.isError || connectionsQuery.isError;

  const refresh = () => {
    void profileQuery.refetch();
    void activitiesQuery.refetch();
    void connectionsQuery.refetch();
  };

  return (
    <Screen scroll refreshing={loading} onRefresh={refresh}>
      <ScreenHeader
        title="History"
        subtitle={`${profileName} activities and connections`}
        right={
          <Pressable
            onPress={() => {
              if (userId) navigation.navigate('UserProfile', { userId });
            }}
            hitSlop={8}
          >
            <Text className="text-sm font-semibold text-sky-600">Profile</Text>
          </Pressable>
        }
      />

      <PillTabs<HistoryTab>
        tabs={[
          { id: 'created', label: `Created (${counts.created})` },
          { id: 'joined', label: `Joined (${counts.joined})` },
          { id: 'connections', label: `Connections (${counts.connections})` },
        ]}
        value={tab}
        onChange={setTab}
      />

      <View className="mt-4">
        {loading ? (
          <LoadingState label="Loading history…" />
        ) : isError ? (
          <ErrorState message="Could not load this history." onRetry={refresh} />
        ) : tab === 'created' ? (
          activities?.organized?.length ? (
            activities.organized.map((activity) => (
              <ActivityHistoryCard
                key={activity._id}
                activity={activity}
                mode="created"
                onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
              />
            ))
          ) : (
            <EmptyState
              title="No activities created"
              message="Activities you organize will appear here."
              actionLabel="Create activity"
              onAction={() => navigation.navigate('CreateActivity')}
            />
          )
        ) : tab === 'joined' ? (
          activities?.joined?.length ? (
            activities.joined.map((activity) => (
              <ActivityHistoryCard
                key={activity._id}
                activity={activity}
                participationStatus={activity.participationStatus}
                mode="joined"
                onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
              />
            ))
          ) : (
            <EmptyState
              title="No activities joined"
              message="Activities you join will appear here."
              actionLabel="Explore activities"
              onAction={() => navigation.navigate('MainTabs', { screen: 'Activities' })}
            />
          )
        ) : connections.length ? (
          connections.map((connection) => (
            <ConnectionHistoryCard
              key={connection._id}
              connection={connection}
              onPress={() => {
                if (connection.user?._id) {
                  navigation.navigate('UserProfile', { userId: connection.user._id });
                }
              }}
            />
          ))
        ) : (
          <EmptyState
            title="No connections yet"
            message="People you connect with will appear here."
            actionLabel="Discover people"
            onAction={() => navigation.navigate('MainTabs', { screen: 'People' })}
          />
        )}
      </View>
    </Screen>
  );
};

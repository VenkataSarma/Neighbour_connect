import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  CalendarDays,
  MapPin,
  PlusCircle,
  Settings as SettingsIcon,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { ActivityCard } from '../components/ActivityCard';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States';
import { SectionHeader } from '../components/ui/Controls';
import { useNearbyActivities, useTodayActivities } from '../hooks/useActivities';
import { useMyProfile } from '../hooks/useProfile';
import { useUnreadNotificationCount } from '../hooks/useNotifications';
import { useAuth } from '../store/authStore';

const StatCard = ({
  label,
  value,
  icon,
  onPress,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  onPress?: () => void;
}) => (
  <Pressable onPress={onPress} disabled={!onPress} className="flex-1">
    <Card className="items-center py-4 mx-1">
      <View className="w-9 h-9 rounded-full bg-sky-50 items-center justify-center mb-2">
        {icon}
      </View>
      <Text className="text-xl font-bold text-slate-900">{value}</Text>
      <Text className="text-[10px] text-slate-500 text-center mt-0.5">{label}</Text>
    </Card>
  </Pressable>
);

const QuickAction = ({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
}) => (
  <Pressable onPress={onPress} className="flex-1">
    <Card className="items-center py-3 mx-1">
      {icon}
      <Text className="text-[11px] font-semibold text-slate-700 mt-1.5 text-center">{label}</Text>
    </Card>
  </Pressable>
);

export const DashboardPage = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const profileQuery = useMyProfile();
  const todayQuery = useTodayActivities();
  const unreadQuery = useUnreadNotificationCount();

  const coordinates = profileQuery.data?.location?.coordinates;
  const nearbyQuery = useNearbyActivities(coordinates ?? null);

  const profile = profileQuery.data;
  const firstName = useMemo(
    () => (user?.fullName || 'there').split(' ')[0],
    [user?.fullName]
  );

  const refreshing =
    profileQuery.isRefetching || todayQuery.isRefetching || nearbyQuery.isRefetching;

  const refresh = () => {
    void profileQuery.refetch();
    void todayQuery.refetch();
    void nearbyQuery.refetch();
    void unreadQuery.refetch();
  };

  const today = todayQuery.data ?? [];
  const nearby = nearbyQuery.data ?? [];

  return (
    <Screen scroll refreshing={refreshing} onRefresh={refresh}>
      <AppHeader
        title={`Hi, ${firstName}`}
        subtitle="Discover what's happening around you"
        onNotifications={() => navigation.navigate('Notifications')}
        unreadCount={unreadQuery.data ?? 0}
      />

      {profileQuery.isLoading ? (
        <LoadingState label="Loading your dashboard…" />
      ) : profileQuery.isError ? (
        <ErrorState
          message="We could not load your profile."
          onRetry={() => void profileQuery.refetch()}
        />
      ) : (
        <>
          <View className="flex-row -mx-1 mb-4">
            <StatCard
              label="Joined"
              value={profile?.activitiesJoined ?? 0}
              icon={<MapPin size={17} color="#0284c7" />}
              onPress={() =>
                navigation.navigate('History', { userId: user?._id, tab: 'joined' })
              }
            />
            <StatCard
              label="Created"
              value={profile?.activitiesCreated ?? 0}
              icon={<CalendarDays size={17} color="#0284c7" />}
              onPress={() =>
                navigation.navigate('History', { userId: user?._id, tab: 'created' })
              }
            />
            <StatCard
              label="Connections"
              value={profile?.connectionsCount ?? 0}
              icon={<Users size={17} color="#0284c7" />}
              onPress={() =>
                navigation.navigate('History', { userId: user?._id, tab: 'connections' })
              }
            />
          </View>

          <View className="flex-row -mx-1 mb-6">
            <QuickAction
              label="Create"
              icon={<PlusCircle size={20} color="#0284c7" />}
              onPress={() => navigation.navigate('CreateActivity')}
            />
            <QuickAction
              label="Find people"
              icon={<Users size={20} color="#0284c7" />}
              onPress={() => navigation.navigate('MainTabs', { screen: 'People' })}
            />
            <QuickAction
              label="History"
              icon={<ShieldCheck size={20} color="#0284c7" />}
              onPress={() =>
                navigation.navigate('History', { userId: user?._id, tab: 'created' })
              }
            />
            <QuickAction
              label="Settings"
              icon={<SettingsIcon size={20} color="#0284c7" />}
              onPress={() => navigation.navigate('Settings')}
            />
          </View>

          <SectionHeader
            title="Happening today"
            actionLabel="View all"
            onAction={() => navigation.navigate('MainTabs', { screen: 'Activities' })}
          />
          {todayQuery.isLoading ? (
            <LoadingState label="Finding activities today…" />
          ) : todayQuery.isError ? (
            <ErrorState onRetry={() => void todayQuery.refetch()} />
          ) : today.length === 0 ? (
            <Card className="mb-6">
              <Text className="text-sm text-slate-600 text-center py-3">
                No activities are scheduled for today. Why not create one?
              </Text>
            </Card>
          ) : (
            <View className="mb-4">
              {today.slice(0, 3).map((activity) => (
                <ActivityCard
                  key={activity._id}
                  activity={activity}
                  onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
                />
              ))}
            </View>
          )}

          <SectionHeader title="Near you" actionLabel="Explore" onAction={() => navigation.navigate('MainTabs', { screen: 'Activities' })} />
          {!coordinates ? (
            <EmptyState
              title="Set your location"
              message="Add a location to your profile to see nearby activities."
              actionLabel="Edit profile"
              onAction={() => navigation.navigate('EditProfile')}
            />
          ) : nearbyQuery.isLoading ? (
            <LoadingState label="Looking around you…" />
          ) : nearbyQuery.isError ? (
            <ErrorState onRetry={() => void nearbyQuery.refetch()} />
          ) : nearby.length === 0 ? (
            <EmptyState
              title="Nothing nearby yet"
              message="Try exploring all activities or create the first one in your area."
              actionLabel="Explore activities"
              onAction={() => navigation.navigate('MainTabs', { screen: 'Activities' })}
            />
          ) : (
            nearby
              .slice(0, 5)
              .map((activity) => (
                <ActivityCard
                  key={activity._id}
                  activity={activity}
                  onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
                />
              ))
          )}
        </>
      )}
    </Screen>
  );
};

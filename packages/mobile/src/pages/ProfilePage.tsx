import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  Briefcase,
  CalendarDays,
  Camera,
  MapPin,
  Pencil,
  Settings as SettingsIcon,
  Shield,
  Users,
} from 'lucide-react-native';
import { AppHeader } from '../components/AppHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { ErrorState, LoadingState } from '../components/ui/States';
import { SectionHeader } from '../components/ui/Controls';
import { ShareActivityButton } from '../components/share/ShareActivityButton';
import {
  useMyProfile,
  useUpdateProfilePhoto,
  useUserActivities,
  useUserConnections,
} from '../hooks/useProfile';
import { useUnreadNotificationCount } from '../hooks/useNotifications';
import { getErrorMessage } from '../lib/errors';
import { pickImage } from '../lib/media';
import { formatDate, formatShortDate, titleCase } from '../lib/format';
import { useAuth } from '../store/authStore';
import type { Activity } from '../types';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const TIMES = ['morning', 'afternoon', 'evening', 'night'];

const ActivityRow = ({
  activity,
  onPress,
}: {
  activity: Activity;
  onPress: () => void;
}) => {
  const date = activity.date ? new Date(activity.date) : null;
  const valid = date && !Number.isNaN(date.getTime());
  return (
    <Pressable onPress={onPress} className="flex-row items-center py-2.5 border-b border-slate-100 last:border-0">
      <View className="w-12 h-12 rounded-xl bg-sky-50 items-center justify-center mr-3">
        <Text className="text-base font-bold text-sky-700 leading-none">
          {valid ? date!.getDate() : '—'}
        </Text>
        <Text className="text-[9px] uppercase text-sky-600 mt-0.5">
          {valid ? date!.toLocaleDateString('en-US', { month: 'short' }) : ''}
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
      <Badge variant={activity.status === 'open' ? 'success' : 'secondary'}>
        {titleCase(activity.status)}
      </Badge>
    </Pressable>
  );
};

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

const StatCard = ({
  label,
  value,
  onPress,
}: {
  label: string;
  value: number;
  onPress?: () => void;
}) => (
  <Pressable onPress={onPress} disabled={!onPress} className="flex-1 mx-1">
    <Card className="items-center py-3">
      <Text className="text-xl font-bold text-sky-600">{value}</Text>
      <Text className="text-[10px] text-slate-500 text-center mt-0.5">{label}</Text>
      {onPress ? <Text className="text-[10px] text-sky-600 mt-0.5">View</Text> : null}
    </Card>
  </Pressable>
);

export const ProfilePage = () => {
  const navigation = useNavigation<any>();
  const { user, updateUser } = useAuth();
  const profileQuery = useMyProfile();
  const activitiesQuery = useUserActivities(user?._id);
  const connectionsQuery = useUserConnections(user?._id);
  const unreadQuery = useUnreadNotificationCount();
  const photoMutation = useUpdateProfilePhoto();

  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const profile = profileQuery.data;
  const activities = activitiesQuery.data;
  const connections = connectionsQuery.data ?? [];

  const handlePhoto = async () => {
    setError(null);
    const picked = await pickImage([1, 1]);
    if (!picked) return;
    setUploading(true);
    photoMutation.mutate(picked, {
      onSuccess: () => {
        if (user) {
          updateUser({
            ...user,
            profile: user.profile
              ? { ...user.profile, profilePhoto: picked.uri }
              : user.profile,
          });
        }
      },
      onError: (mutationError) =>
        setError(getErrorMessage(mutationError, 'Could not upload the photo.')),
      onSettled: () => setUploading(false),
    });
  };

  const refresh = () => {
    void profileQuery.refetch();
    void activitiesQuery.refetch();
    void connectionsQuery.refetch();
    void unreadQuery.refetch();
  };

  if (profileQuery.isLoading) {
    return (
      <Screen>
        <AppHeader
          title="My profile"
          onNotifications={() => navigation.navigate('Notifications')}
          unreadCount={unreadQuery.data ?? 0}
        />
        <LoadingState label="Loading your profile…" />
      </Screen>
    );
  }

  if (profileQuery.isError || !profile) {
    return (
      <Screen>
        <AppHeader title="My profile" />
        <ErrorState
          message="We could not load your profile."
          onRetry={() => void profileQuery.refetch()}
        />
      </Screen>
    );
  }

  const coords = profile.location?.coordinates ?? [78.4867, 17.385];
  const activeDays = DAYS.filter((day) => profile.availability?.[day]);
  const activeTimes = TIMES.filter((time) => profile.availability?.[time]);

  return (
    <Screen scroll refreshing={profileQuery.isRefetching} onRefresh={refresh}>
      <AppHeader
        title="My profile"
        subtitle={`@${profile.user?.username ?? user?.username ?? 'user'}`}
        onNotifications={() => navigation.navigate('Notifications')}
        unreadCount={unreadQuery.data ?? 0}
        right={
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            hitSlop={8}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center"
          >
            <SettingsIcon size={18} color="#0f172a" />
          </Pressable>
        }
      />

      {error ? (
        <View className="rounded-xl px-4 py-3 mb-3 border bg-red-50 border-red-200">
          <Text className="text-sm text-red-700">{error}</Text>
        </View>
      ) : null}

      <Card className="mb-4">
        <View className="flex-row items-start">
          <View className="relative">
            <Avatar src={profile.profilePhoto} name={profile.user?.fullName} size="xxl" />
            <Pressable
              onPress={() => void handlePhoto()}
              disabled={uploading}
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-sky-500 border-2 border-white items-center justify-center"
            >
              <Camera size={14} color="#ffffff" />
            </Pressable>
          </View>
          <View className="flex-1 ml-4 pt-2">
            <Text className="text-xl font-bold text-slate-900" numberOfLines={1}>
              {profile.user?.fullName ?? user?.fullName ?? 'Neighbour'}
            </Text>
            <Text className="text-sm text-slate-500 mb-2">
              @{profile.user?.username ?? user?.username ?? 'user'}
            </Text>
            <View className="flex-row flex-wrap">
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
          </View>
        </View>

        <Text className="text-sm text-slate-600 mt-3 leading-5">
          {profile.bio || 'No bio added yet.'}
        </Text>

        <View className="flex-row flex-wrap items-center mt-3">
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

        <View className="flex-row mt-4">
          <Button
            title="Edit profile"
            variant="outline"
            size="sm"
            onPress={() => navigation.navigate('EditProfile')}
            icon={<Pencil size={14} color="#0f172a" />}
            className="flex-1 mr-2"
          />
          <Button
            title="Settings"
            variant="ghost"
            size="sm"
            onPress={() => navigation.navigate('Settings')}
            icon={<SettingsIcon size={14} color="#475569" />}
            className="flex-1"
          />
        </View>
      </Card>

      <View className="flex-row -mx-1 mb-5">
        <StatCard
          label="Created"
          value={profile.activitiesCreated ?? 0}
          onPress={() =>
            user?._id &&
            navigation.navigate('History', { userId: user._id, tab: 'created' })
          }
        />
        <StatCard
          label="Joined"
          value={profile.activitiesJoined ?? 0}
          onPress={() =>
            user?._id && navigation.navigate('History', { userId: user._id, tab: 'joined' })
          }
        />
        <StatCard
          label="Connections"
          value={profile.connectionsCount ?? 0}
          onPress={() =>
            user?._id &&
            navigation.navigate('History', { userId: user._id, tab: 'connections' })
          }
        />
        <StatCard label="Reputation" value={profile.reputation ?? 0} />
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
        <ChipSection title="Languages" items={profile.languages ?? []} />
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
            <Text className="text-[11px] text-slate-400 mt-1">
              Your approximate location helps people find activities near you.
            </Text>
          </View>
        </View>
      </Card>

      <SectionHeader
        title={`My activities (${(activities?.organized?.length ?? 0) + (activities?.joined?.length ?? 0)})`}
        actionLabel="History"
        onAction={() =>
          user?._id && navigation.navigate('History', { userId: user._id, tab: 'created' })
        }
      />
      <Card className="mb-4">
        {activitiesQuery.isLoading ? (
          <Text className="text-sm text-slate-500 py-2">Loading activities…</Text>
        ) : (activities?.organized?.length ?? 0) + (activities?.joined?.length ?? 0) === 0 ? (
          <Text className="text-sm text-slate-500 py-2">No activities yet.</Text>
        ) : (
          <>
            {(activities?.organized ?? []).slice(0, 3).map((activity) => (
              <ActivityRow
                key={activity._id}
                activity={activity}
                onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
              />
            ))}
            {(activities?.joined ?? []).slice(0, 3).map((activity) => (
              <ActivityRow
                key={activity._id}
                activity={activity}
                onPress={() => navigation.navigate('ActivityDetail', { id: activity._id })}
              />
            ))}
          </>
        )}
      </Card>

      <SectionHeader
        title={`Connections (${connections.length || profile.connectionsCount || 0})`}
        actionLabel="Find people"
        onAction={() => navigation.navigate('MainTabs', { screen: 'People' })}
      />
      <Card className="mb-8">
        {connectionsQuery.isLoading ? (
          <Text className="text-sm text-slate-500 py-2">Loading connections…</Text>
        ) : connections.length === 0 ? (
          <View className="flex-row items-center py-2">
            <Users size={17} color="#64748b" />
            <Text className="text-sm text-slate-500 ml-2">No connections yet.</Text>
          </View>
        ) : (
          connections.slice(0, 6).map((connection) => (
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
              <Text className="text-[10px] text-slate-400">
                {formatShortDate(connection.connectedAt)}
              </Text>
            </Pressable>
          ))
        )}
      </Card>

    </Screen>
  );
};

import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { CalendarDays, MapPin, Users } from 'lucide-react-native';
import { ShareActivityButton } from './share/ShareActivityButton';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { resolveAssetUrl } from '../lib/api';
import { formatShortDate, formatTime, titleCase } from '../lib/format';
import type { Activity } from '../types';

export const activityCategoryName = (activity: Activity): string => {
  if (activity.category && typeof activity.category === 'object') return activity.category.name;
  return activity.categoryName || 'Community';
};

const statusVariant = (
  status: Activity['status']
): 'success' | 'warning' | 'danger' | 'default' => {
  if (status === 'open') return 'success';
  if (status === 'full') return 'warning';
  if (status === 'cancelled' || status === 'expired') return 'danger';
  return 'default';
};

export const ActivityCard = ({
  activity,
  onPress,
  showStatus = true,
}: {
  activity: Activity;
  onPress?: () => void;
  showStatus?: boolean;
}) => {
  const image = resolveAssetUrl(activity.image);
  const category = activityCategoryName(activity);

  return (
    <Pressable onPress={onPress} disabled={!onPress} className="mb-3">
      <Card padded={false} className="overflow-hidden">
        {image ? (
          <Image source={{ uri: image }} className="w-full h-40" resizeMode="cover" />
        ) : (
          <View className="w-full h-28 bg-sky-100 items-center justify-center">
            <Text className="text-sky-700 font-bold text-lg">{category}</Text>
          </View>
        )}

        <View className="p-4">
          <View className="flex-row items-start justify-between mb-1">
            <Text className="flex-1 text-base font-bold text-slate-900 pr-2" numberOfLines={2}>
              {activity.title}
            </Text>
            {showStatus ? (
              <Badge variant={statusVariant(activity.status)}>{titleCase(activity.status)}</Badge>
            ) : null}
          </View>

          <View className="flex-row flex-wrap items-center mb-2">
            <Badge variant="info" className="mr-2">
              {category}
            </Badge>
            {activity.participationType !== 'open' ? (
              <Badge variant="warning">{titleCase(activity.participationType)}</Badge>
            ) : null}
          </View>

          <View className="flex-row items-center mb-1">
            <CalendarDays size={14} color="#64748b" />
            <Text className="text-slate-600 text-xs ml-1.5">
              {formatShortDate(activity.date)}
              {activity.startTime ? ` · ${formatTime(activity.startTime)}` : ''}
            </Text>
          </View>

          <View className="flex-row items-center mb-1">
            <MapPin size={14} color="#64748b" />
            <Text className="text-slate-600 text-xs ml-1.5 flex-1" numberOfLines={1}>
              {[activity.venue, activity.locality, activity.city].filter(Boolean).join(' · ') ||
                'Location to be confirmed'}
            </Text>
          </View>

          <View className="flex-row items-center">
            <Users size={14} color="#64748b" />
            <Text className="text-slate-600 text-xs ml-1.5">
              {activity.currentParticipants ?? 1}/{activity.maxParticipants} participants
            </Text>
            {activity.distance != null ? (
              <Text className="text-slate-400 text-xs ml-auto">
                {(activity.distance / 1000).toFixed(1)} km away
              </Text>
            ) : null}
          </View>

          {activity.description ? (
            <Text className="text-slate-500 text-sm mt-2" numberOfLines={2}>
              {activity.description}
            </Text>
          ) : null}

          <View className="flex-row items-center justify-end mt-3">
            <ShareActivityButton activityId={activity._id} title={activity.title} compact />
          </View>
        </View>
      </Card>
    </Pressable>
  );
};

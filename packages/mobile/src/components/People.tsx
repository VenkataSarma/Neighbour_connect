import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AlertCircle, Check, UserPlus, UserMinus, Undo2 } from 'lucide-react-native';
import { Avatar } from './ui/Avatar';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import type { ConnectionStatus, PeopleProfile } from '../types';

export const ConnectionActions = ({
  status,
  isRequester,
  loading,
  onConnect,
  onRemove,
  onRespond,
}: {
  status: ConnectionStatus;
  isRequester: boolean;
  loading?: boolean;
  onConnect: () => void;
  onRemove: () => void;
  onRespond: (action: 'accept' | 'reject') => void;
}) => {
  if (status === 'accepted') {
    return (
      <Button
        title="Connected"
        variant="outline"
        size="sm"
        onPress={onRemove}
        loading={loading}
        icon={<Check size={14} color="#0f172a" />}
      />
    );
  }

  if (status === 'pending' && isRequester) {
    return (
      <Button
        title="Withdraw"
        variant="outline"
        size="sm"
        onPress={onRemove}
        loading={loading}
        icon={<Undo2 size={14} color="#0f172a" />}
      />
    );
  }

  if (status === 'pending' && !isRequester) {
    return (
      <View className="flex-row">
        <Button
          title="Accept"
          size="sm"
          onPress={() => onRespond('accept')}
          loading={loading}
          className="mr-2"
        />
        <Button
          title="Decline"
          variant="outline"
          size="sm"
          onPress={() => onRespond('reject')}
          loading={loading}
        />
      </View>
    );
  }

  if (status === 'rejected' || status === 'blocked') {
    return (
      <Button
        title="Clear request"
        variant="ghost"
        size="sm"
        onPress={onRemove}
        loading={loading}
        icon={<AlertCircle size={14} color="#64748b" />}
      />
    );
  }

  return (
    <Button
      title="Connect"
      size="sm"
      onPress={onConnect}
      loading={loading}
      icon={<UserPlus size={14} color="#ffffff" />}
    />
  );
};

export const PersonCard = ({
  person,
  onOpenProfile,
  onMessage,
  actions,
}: {
  person: PeopleProfile;
  onOpenProfile: () => void;
  onMessage?: () => void;
  actions?: React.ReactNode;
}) => {
  const user = person.user;
  const location = [person.locality, person.city].filter(Boolean).join(', ');

  return (
    <Card className="mb-3">
      <View className="flex-row items-start">
        <Pressable onPress={onOpenProfile} hitSlop={6}>
          <Avatar
            src={person.profilePhoto}
            name={user?.fullName}
            size="lg"
          />
        </Pressable>
        <View className="flex-1 ml-3">
          <Pressable onPress={onOpenProfile} hitSlop={6}>
            <Text className="text-base font-bold text-slate-900" numberOfLines={1}>
              {user?.fullName || 'Neighbour'}
            </Text>
            <Text className="text-xs text-slate-500 mb-1" numberOfLines={1}>
              @{user?.username || 'user'}
              {person.occupation ? ` · ${person.occupation}` : ''}
            </Text>
          </Pressable>
          {location ? (
            <Text className="text-xs text-slate-500" numberOfLines={1}>
              {location}
            </Text>
          ) : null}
          <View className="flex-row flex-wrap mt-2">
            {(person.interests ?? []).slice(0, 3).map((interest) => (
              <Badge key={interest} variant="default" className="mr-1.5 mb-1">
                {interest}
              </Badge>
            ))}
          </View>
        </View>
      </View>

      {person.bio ? (
        <Text className="text-sm text-slate-600 mt-2" numberOfLines={2}>
          {person.bio}
        </Text>
      ) : null}

      <View className="flex-row items-center justify-between mt-3">
        <View className="flex-row">
          <View className="mr-4">
            <Text className="text-sm font-bold text-slate-900 text-center">
              {person.connectionsCount || 0}
            </Text>
            <Text className="text-[10px] text-slate-500">Connections</Text>
          </View>
          <View className="mr-4">
            <Text className="text-sm font-bold text-slate-900 text-center">
              {person.activitiesCreated || 0}
            </Text>
            <Text className="text-[10px] text-slate-500">Created</Text>
          </View>
          <View>
            <Text className="text-sm font-bold text-slate-900 text-center">
              {person.activitiesJoined || 0}
            </Text>
            <Text className="text-[10px] text-slate-500">Joined</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          {onMessage ? (
            <Button
              title="Message"
              variant="ghost"
              size="sm"
              onPress={onMessage}
              className="mr-1"
            />
          ) : null}
          {actions}
        </View>
      </View>
    </Card>
  );
};

export const ConnectionRow = ({
  name,
  photo,
  subtitle,
  onPress,
  onMessage,
  onRemove,
}: {
  name: string;
  photo?: string | null;
  subtitle?: string;
  onPress?: () => void;
  onMessage?: () => void;
  onRemove?: () => void;
}) => (
  <Pressable onPress={onPress} disabled={!onPress}>
    <Card className="mb-2 flex-row items-center">
      <Avatar src={photo} name={name} size="md" />
      <View className="flex-1 ml-3">
        <Text className="text-sm font-semibold text-slate-900" numberOfLines={1}>
          {name}
        </Text>
        {subtitle ? (
          <Text className="text-xs text-slate-500" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onMessage ? (
        <Button title="Message" variant="ghost" size="sm" onPress={onMessage} className="mr-1" />
      ) : null}
      {onRemove ? (
        <Button
          title="Remove"
          variant="ghost"
          size="sm"
          onPress={onRemove}
          icon={<UserMinus size={14} color="#64748b" />}
        />
      ) : null}
    </Card>
  </Pressable>
);

export const StatusRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <View className="mb-3">
    <Text className="text-[11px] uppercase tracking-wide text-slate-400 mb-1">{label}</Text>
    <View>{typeof value === 'string' ? <Text className="text-sm text-slate-800">{value}</Text> : value}</View>
  </View>
);

export const AvailabilityPill = ({ label, active }: { label: string; active: boolean }) => (
  <Badge variant={active ? 'success' : 'default'} className="mr-1.5 mb-1">
    {label}
  </Badge>
);

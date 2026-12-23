import React, { useContext } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  NavigationContainerRefContext,
  type NavigationContainerRef,
} from '@react-navigation/native';
import { Bell } from 'lucide-react-native';
import type { RootStackParamList } from '../navigation/types';
import { BrandLogo } from './BrandLogo';

export const AppHeader = ({
  title,
  subtitle,
  onNotifications,
  unreadCount = 0,
  right,
}: {
  title: string;
  subtitle?: string;
  onNotifications?: () => void;
  unreadCount?: number;
  right?: React.ReactNode;
}) => {
  const navRef = useContext(
    NavigationContainerRefContext
  ) as NavigationContainerRef<RootStackParamList> | null;

  return (
    <View className="mb-4">
      <BrandLogo
        height={32}
        onPress={() => navRef?.navigate('MainTabs', { screen: 'Dashboard' })}
        className="mb-2"
      />
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-2xl font-bold text-slate-900" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text className="text-sm text-slate-500 mt-0.5" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View className="flex-row items-center">
          {onNotifications ? (
            <Pressable
              onPress={onNotifications}
              hitSlop={8}
              className="w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center mr-2"
            >
              <Bell size={19} color="#0f172a" />
              {unreadCount > 0 ? (
                <View className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-red-500 items-center justify-center px-1">
                  <Text className="text-white text-[10px] font-bold">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ) : null}
          {right}
        </View>
      </View>
    </View>
  );
};

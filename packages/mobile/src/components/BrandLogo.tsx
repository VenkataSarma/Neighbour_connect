import React, { useContext } from 'react';
import { Image, Pressable } from 'react-native';
import {
  NavigationContainerRefContext,
  type NavigationContainerRef,
} from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';

const LOGO_ASPECT_RATIO = 2083 / 601;

export const BrandLogo = ({
  height = 48,
  onPress,
  className = '',
}: {
  height?: number;
  onPress?: () => void;
  className?: string;
}) => {
  const navRef = useContext(
    NavigationContainerRefContext
  ) as NavigationContainerRef<RootStackParamList> | null;

  const handlePress = onPress ?? (() => navRef?.navigate('Login'));

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Sahavaas home"
      className={`items-center justify-center rounded-lg ${className}`}
    >
      <Image
        source={require('../../assets/logo-transparent.png')}
        resizeMode="contain"
        style={{ height, width: Math.round(height * LOGO_ASPECT_RATIO) }}
        accessibilityLabel="Sahavaas"
      />
    </Pressable>
  );
};

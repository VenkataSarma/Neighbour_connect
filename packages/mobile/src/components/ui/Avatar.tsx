import React from 'react';
import { Image, Text, View } from 'react-native';
import { resolveAssetUrl } from '../../lib/api';
import { initials } from '../../lib/format';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: AvatarSize;
  className?: string;
}

const PIXELS: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 64,
  xl: 80,
  xxl: 112,
};

const TEXT_SIZE: Record<AvatarSize, number> = {
  xs: 10,
  sm: 12,
  md: 15,
  lg: 22,
  xl: 28,
  xxl: 38,
};

export const Avatar = ({ src, name, size = 'md', className = '' }: AvatarProps) => {
  const dimension = PIXELS[size];
  const uri = resolveAssetUrl(src);

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: dimension, height: dimension, borderRadius: dimension / 2 }}
        className={className}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={{ width: dimension, height: dimension, borderRadius: dimension / 2 }}
      className={`bg-sky-500 items-center justify-center ${className}`}
    >
      <Text style={{ fontSize: TEXT_SIZE[size] }} className="text-white font-bold">
        {initials(name)}
      </Text>
    </View>
  );
};

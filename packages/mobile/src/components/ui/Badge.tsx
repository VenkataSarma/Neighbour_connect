import React from 'react';
import { Text, View } from 'react-native';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';
  size?: 'sm' | 'md';
  className?: string;
}

const CONTAINER: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'bg-slate-100',
  success: 'bg-emerald-100',
  warning: 'bg-amber-100',
  danger: 'bg-red-100',
  info: 'bg-sky-100',
  secondary: 'bg-slate-200',
};

const TEXT: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'text-slate-700',
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-red-700',
  info: 'text-sky-700',
  secondary: 'text-slate-700',
};

export const Badge = ({
  children,
  variant = 'default',
  size = 'sm',
  className = '',
}: BadgeProps) => (
  <View
    className={`${CONTAINER[variant]} ${
      size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1'
    } rounded-full self-start ${className}`}
  >
    <Text className={`${TEXT[variant]} ${size === 'sm' ? 'text-[11px]' : 'text-xs'} font-semibold`}>
      {children}
    </Text>
  </View>
);

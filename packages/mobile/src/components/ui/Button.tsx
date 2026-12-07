import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

const CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-sky-500',
  secondary: 'bg-slate-200',
  ghost: 'bg-transparent',
  danger: 'bg-red-500',
  outline: 'bg-white border border-slate-300',
};

const TEXT: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-slate-900',
  ghost: 'text-slate-600',
  danger: 'text-white',
  outline: 'text-slate-900',
};

const PADDING: Record<ButtonSize, string> = {
  sm: 'px-3 py-2',
  md: 'px-5 py-3',
  lg: 'px-6 py-4',
};

export const Button = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  className = '',
}: ButtonProps) => {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`${CONTAINER[variant]} ${PADDING[size]} rounded-xl flex-row items-center justify-center ${
        fullWidth ? 'w-full' : ''
      } ${isDisabled ? 'opacity-60' : ''} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#ffffff' : '#0284c7'} />
      ) : (
        <>
          {icon ? <View className="mr-2">{icon}</View> : null}
          <Text className={`${TEXT[variant]} font-semibold text-center`}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

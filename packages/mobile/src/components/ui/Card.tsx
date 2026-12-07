import React from 'react';
import { View, type ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}

export const Card = ({ children, className = '', padded = true, ...rest }: CardProps) => (
  <View
    {...rest}
    className={`bg-white border border-slate-200 rounded-2xl ${padded ? 'p-4' : ''} ${className}`}
  >
    {children}
  </View>
);

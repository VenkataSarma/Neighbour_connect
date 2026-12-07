import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Inbox, RefreshCw, WifiOff } from 'lucide-react-native';
import { Button } from './Button';

export const LoadingState = ({ label = 'Loading…' }: { label?: string }) => (
  <View className="flex-1 items-center justify-center py-16">
    <ActivityIndicator size="large" color="#0ea5e9" />
    <Text className="text-slate-500 mt-3 text-sm">{label}</Text>
  </View>
);

export const ErrorState = ({
  message = 'Something went wrong.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) => (
  <View className="items-center justify-center py-14 px-6">
    <View className="w-14 h-14 rounded-full bg-red-50 items-center justify-center mb-4">
      <WifiOff size={26} color="#ef4444" />
    </View>
    <Text className="text-slate-900 font-semibold text-base text-center mb-1">
      Could not load this page
    </Text>
    <Text className="text-slate-500 text-sm text-center mb-5">{message}</Text>
    {onRetry ? (
      <Button
        title="Try again"
        variant="outline"
        size="sm"
        onPress={onRetry}
        icon={<RefreshCw size={15} color="#0f172a" />}
      />
    ) : null}
  </View>
);

export const EmptyState = ({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <View className="items-center justify-center py-14 px-6">
    <View className="w-14 h-14 rounded-full bg-slate-100 items-center justify-center mb-4">
      <Inbox size={26} color="#64748b" />
    </View>
    <Text className="text-slate-900 font-semibold text-base text-center mb-1">{title}</Text>
    {message ? <Text className="text-slate-500 text-sm text-center">{message}</Text> : null}
    {actionLabel && onAction ? (
      <View className="mt-5">
        <Button title={actionLabel} size="sm" onPress={onAction} />
      </View>
    ) : null}
  </View>
);

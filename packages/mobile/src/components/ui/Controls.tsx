import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
}

export const Chip = ({ label, selected = false, onPress, className = '' }: ChipProps) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    className={`px-3.5 py-2 rounded-full border mr-2 mb-2 ${
      selected ? 'bg-sky-500 border-sky-500' : 'bg-white border-slate-200'
    } ${className}`}
  >
    <Text
      className={`text-xs font-semibold ${selected ? 'text-white' : 'text-slate-600'}`}
      numberOfLines={1}
    >
      {label}
    </Text>
  </Pressable>
);

export const ChipRow = ({
  options,
  value,
  onChange,
  allLabel,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  allLabel?: string;
}) => {
  const seen = new Set<string>();
  const unique = options.filter((option) => {
    if (seen.has(option)) return false;
    seen.add(option);
    return true;
  });

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingRight: 8 }}
      className="mb-1"
    >
      {allLabel ? (
        <Chip label={allLabel} selected={value === ''} onPress={() => onChange('')} />
      ) : null}
      {unique.map((option) => (
        <Chip
          key={option}
          label={option}
          selected={value === option}
          onPress={() => onChange(option)}
        />
      ))}
    </ScrollView>
  );
};

export const PillTabs = <T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string; badge?: number }[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <View className="flex-row bg-slate-100 rounded-xl p-1">
    {tabs.map((tab) => {
      const active = tab.id === value;
      return (
        <Pressable
          key={tab.id}
          onPress={() => onChange(tab.id)}
          className={`flex-1 rounded-lg py-2 items-center justify-center flex-row ${
            active ? 'bg-white' : ''
          }`}
        >
          <Text
            className={`text-xs font-semibold ${active ? 'text-slate-900' : 'text-slate-500'}`}
          >
            {tab.label}
          </Text>
          {tab.badge ? (
            <View className="ml-1.5 min-w-[18px] h-[18px] rounded-full bg-sky-500 items-center justify-center px-1">
              <Text className="text-white text-[10px] font-bold">{tab.badge}</Text>
            </View>
          ) : null}
        </Pressable>
      );
    })}
  </View>
);

export const SectionHeader = ({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <View className="flex-row items-center justify-between mb-3">
    <Text className="text-lg font-bold text-slate-900">{title}</Text>
    {actionLabel && onAction ? (
      <Pressable onPress={onAction} hitSlop={8}>
        <Text className="text-sky-600 text-sm font-semibold">{actionLabel}</Text>
      </Pressable>
    ) : null}
  </View>
);

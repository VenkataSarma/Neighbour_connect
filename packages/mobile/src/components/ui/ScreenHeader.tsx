import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  showBack?: boolean;
}

export const ScreenHeader = ({
  title,
  subtitle,
  right,
  onBack,
  showBack = true,
}: ScreenHeaderProps) => {
  const navigation = useNavigation<any>();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (navigation.canGoBack()) navigation.goBack();
  };

  return (
    <View className="flex-row items-center mb-4">
      {showBack ? (
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center mr-3"
        >
          <ChevronLeft size={20} color="#0f172a" />
        </Pressable>
      ) : null}
      <View className="flex-1">
        <Text className="text-xl font-bold text-slate-900" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View className="ml-2">{right}</View> : null}
    </View>
  );
};

import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Card } from './ui/Card';

export const AuthLayout = ({
  title,
  subtitle,
  children,
  footer,
  onBack,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onBack?: () => void;
}) => (
  <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    className="flex-1 bg-slate-50"
  >
    <SafeAreaView className="flex-1">
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 20, justifyContent: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={10}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center mb-6"
          >
            <ArrowLeft size={18} color="#0f172a" />
          </Pressable>
        ) : null}

        <View className="items-center mb-6">
          <View className="w-16 h-16 rounded-2xl bg-sky-500 items-center justify-center mb-4">
            <Text className="text-white text-2xl font-bold">NC</Text>
          </View>
          <Text className="text-3xl font-bold text-slate-900 text-center">{title}</Text>
          {subtitle ? (
            <Text className="text-slate-500 text-center mt-2 text-sm">{subtitle}</Text>
          ) : null}
        </View>

        <Card className="p-5">{children}</Card>
        {footer ? <View className="mt-6">{footer}</View> : null}
      </ScrollView>
    </SafeAreaView>
  </KeyboardAvoidingView>
);

import React from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  className?: string;
  padded?: boolean;
  safeTop?: boolean;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
}

export const Screen = ({
  children,
  scroll = false,
  refreshing = false,
  onRefresh,
  className = '',
  padded = true,
  safeTop = true,
  keyboardShouldPersistTaps = 'handled',
}: ScreenProps) => {
  const edges = safeTop
    ? (['top', 'left', 'right'] as const)
    : (['left', 'right'] as const);

  if (scroll) {
    return (
      <SafeAreaView edges={edges} className={`flex-1 bg-slate-50 ${className}`}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            padding: padded ? 16 : 0,
            paddingBottom: 40,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#0ea5e9"
                colors={['#0ea5e9']}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={edges} className={`flex-1 bg-slate-50 ${className}`}>
      <View className={`flex-1 ${padded ? 'px-4 pt-3' : ''}`}>{children}</View>
    </SafeAreaView>
  );
};

export const PlainScreen = ({
  children,
  scroll = false,
  refreshControl,
  className = '',
  padded = true,
  keyboardShouldPersistTaps = 'handled',
}: {
  children: React.ReactNode;
  scroll?: boolean;
  refreshControl?: React.ReactElement;
  className?: string;
  padded?: boolean;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
}) => {
  if (scroll) {
    return (
      <ScrollView
        className={`flex-1 bg-slate-50 ${className}`}
        contentContainerStyle={{
          padding: padded ? 16 : 0,
          paddingBottom: 40,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
    );
  }

  return <View className={`flex-1 bg-slate-50 ${className} ${padded ? 'p-4' : ''}`}>{children}</View>;
};

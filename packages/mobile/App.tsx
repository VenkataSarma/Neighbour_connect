import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme, type Theme } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { Compass, Home, MessageCircle, User, Users } from 'lucide-react-native';
import { queryClient } from './src/lib/queryClient';
import { AuthProvider, useAuth } from './src/store/authStore';
import { AccountGates } from './src/components/auth/AccountGates';
import { BrandLogo } from './src/components/BrandLogo';
import { RealtimeProvider } from './src/store/realtime';
import { useConversations, totalUnreadMessages } from './src/hooks/useMessages';
import type { MainTabParamList, RootStackParamList } from './src/navigation/types';
import { LoginPage } from './src/pages/auth/LoginPage';
import { RegisterPage } from './src/pages/auth/RegisterPage';
import { ForgotPasswordPage } from './src/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './src/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from './src/pages/auth/VerifyEmailPage';
import { DashboardPage } from './src/pages/DashboardPage';
import { ActivitiesPage } from './src/pages/ActivitiesPage';
import { PeoplePage } from './src/pages/PeoplePage';
import { MessagesPage } from './src/pages/MessagesPage';
import { ProfilePage } from './src/pages/ProfilePage';
import { ActivityDetailPage } from './src/pages/ActivityDetailPage';
import { CreateActivityPage, EditActivityPage } from './src/pages/CreateActivityPage';
import { UserProfilePage } from './src/pages/UserProfilePage';
import { EditProfilePage } from './src/pages/EditProfilePage';
import { HistoryPage } from './src/pages/HistoryPage';
import { SettingsPage } from './src/pages/SettingsPage';
import { ChatPage } from './src/pages/ChatPage';
import { NewChatPage } from './src/pages/NewChatPage';
import { NotificationsPage } from './src/pages/NotificationsPage';
import { InfoHubPage } from './src/pages/info/InfoHubPage';
import { CommunityGuidelinesPage } from './src/pages/info/CommunityGuidelinesPage';
import { HelpCenterPage } from './src/pages/info/HelpCenterPage';
import { CareersPage } from './src/pages/info/CareersPage';
import { ContactPage } from './src/pages/info/ContactPage';
import { BlogPage } from './src/pages/info/BlogPage';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#f8fafc',
    card: '#ffffff',
    primary: '#0ea5e9',
    text: '#0f172a',
    border: '#e2e8f0',
  },
};

const MainTabs = () => {
  const conversationsQuery = useConversations();
  const unreadMessages = totalUnreadMessages(conversationsQuery.data);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0284c7',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e2e8f0',
          borderTopWidth: 1,
          height: 62,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardPage}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Activities"
        component={ActivitiesPage}
        options={{
          title: 'Activities',
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="People"
        component={PeoplePage}
        options={{
          title: 'People',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesPage}
        options={{
          title: 'Messages',
          tabBarIcon: ({ color, size }) => <MessageCircle color={color} size={size} />,
          tabBarBadge:
            unreadMessages > 0 ? (unreadMessages > 99 ? '99+' : unreadMessages) : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#ef4444',
            color: '#ffffff',
            fontSize: 10,
            fontWeight: '700',
            minWidth: 18,
            height: 18,
            lineHeight: 16,
          },
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfilePage}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};

const BootScreen = () => (
  <View className="flex-1 items-center justify-center bg-slate-50">
    <BrandLogo height={48} className="mb-4" />
    <ActivityIndicator size="large" color="#0ea5e9" />
    <Text className="text-slate-500 text-sm mt-3">Loading…</Text>
  </View>
);

const AppNavigator = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <BootScreen />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="ActivityDetail" component={ActivityDetailPage} />
          <Stack.Screen name="CreateActivity" component={CreateActivityPage} />
          <Stack.Screen name="EditActivity" component={EditActivityPage} />
          <Stack.Screen name="UserProfile" component={UserProfilePage} />
          <Stack.Screen name="EditProfile" component={EditProfilePage} />
          <Stack.Screen name="History" component={HistoryPage} />
          <Stack.Screen name="Settings" component={SettingsPage} />
          <Stack.Screen name="Chat" component={ChatPage} />
          <Stack.Screen name="NewChat" component={NewChatPage} />
          <Stack.Screen name="Notifications" component={NotificationsPage} />
          <Stack.Screen name="VerifyEmail" component={VerifyEmailPage} />
          <Stack.Screen name="InfoHub" component={InfoHubPage} />
          <Stack.Screen name="CommunityGuidelines" component={CommunityGuidelinesPage} />
          <Stack.Screen name="HelpCenter" component={HelpCenterPage} />
          <Stack.Screen name="Careers" component={CareersPage} />
          <Stack.Screen name="Contact" component={ContactPage} />
          <Stack.Screen name="Blog" component={BlogPage} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginPage} />
          <Stack.Screen name="Register" component={RegisterPage} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordPage} />
          <Stack.Screen name="ResetPassword" component={ResetPasswordPage} />
          <Stack.Screen name="VerifyEmail" component={VerifyEmailPage} />
          <Stack.Screen name="InfoHub" component={InfoHubPage} />
          <Stack.Screen name="CommunityGuidelines" component={CommunityGuidelinesPage} />
          <Stack.Screen name="HelpCenter" component={HelpCenterPage} />
          <Stack.Screen name="Careers" component={CareersPage} />
          <Stack.Screen name="Contact" component={ContactPage} />
          <Stack.Screen name="Blog" component={BlogPage} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RealtimeProvider>
              <StatusBar style="dark" />
              <NavigationContainer theme={navTheme}>
                <AppNavigator />
              </NavigationContainer>
              <AccountGates />
            </RealtimeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

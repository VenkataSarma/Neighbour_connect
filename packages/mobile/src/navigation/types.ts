import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Dashboard: undefined;
  Activities: undefined;
  People: undefined;
  Messages: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { token?: string } | undefined;
  VerifyEmail: { token?: string } | undefined;

  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ActivityDetail: { id: string };
  CreateActivity: undefined;
  EditActivity: { id: string };
  UserProfile: { userId: string };
  EditProfile: undefined;
  History: { userId: string; tab?: 'created' | 'joined' | 'connections' };
  Settings: undefined;
  Chat: { conversationId: string };
  NewChat: undefined;
  Notifications: undefined;
  InfoHub: undefined;
  CommunityGuidelines: undefined;
  HelpCenter: undefined;
  Careers: undefined;
  Contact: undefined;
  Blog: undefined;
};

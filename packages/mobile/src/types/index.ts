export interface UserPreferences {
  pushNotifications: boolean;
  emailDigests: boolean;
  theme?: 'light' | 'dark' | 'system';
}

export interface User {
  _id: string;
  email: string;
  fullName: string;
  username: string;
  phone?: string;
  role: 'user' | 'admin';
  isEmailVerified: boolean;
  preferences?: UserPreferences;
  createdAt?: string;
  profile?: UserProfile;
}

export interface AccountDetails {
  user: User;
  profile?: UserProfile;
}

export interface UserProfile {
  _id: string;
  user: string;
  profilePhoto?: string;
  bio?: string;
  dateOfBirth?: string;
  occupation?: string;
  city: string;
  locality: string;
  location?: {
    type: 'Point';
    coordinates: [number, number];
  };
  interests: string[];
  hobbies: string[];
  skills: string[];
  languages: string[];
  availability: Record<string, boolean>;
  preferredCategories: string[];
  isDiscoverable: boolean;
  profileVisibility: 'public' | 'connections' | 'private';
  onboardingCompleted: boolean;
  onboardingStep: number;
  connectionsCount: number;
  activitiesCreated: number;
  activitiesJoined: number;
  reputation: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileUser {
  _id: string;
  fullName: string;
  username: string;
  email?: string;
  phone?: string;
  role?: 'user' | 'admin';
}

/** Profile returned by /profile/:userId with the linked user populated. */
export type Profile = Omit<UserProfile, 'user'> & { user: ProfileUser };

export interface ProfileActivities {
  organized: Activity[];
  joined: (Activity & { participationStatus?: ParticipantStatus | null })[];
}

export interface ProfileConnection {
  _id: string;
  user: ProfileUser;
  profilePhoto?: string;
  connectedAt: string;
}

export type ParticipantStatus =
  | 'interested'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'left'
  | 'completed';

export interface Activity {
  _id: string;
  title: string;
  description: string;
  category: Category | string;
  categoryName?: string;
  subcategory?: string;
  image?: string;
  organizer: ProfileUser;
  date: string;
  startTime: string;
  endTime?: string;
  city: string;
  locality: string;
  venue?: string;
  meetingPoint?: string;
  additionalInfo?: string;
  location?: { type: 'Point'; coordinates: [number, number] };
  maxParticipants: number;
  currentParticipants: number;
  participationType: 'open' | 'approval' | 'invite';
  visibility: 'public' | 'restricted';
  status: 'draft' | 'open' | 'full' | 'cancelled' | 'completed' | 'expired';
  cancelReason?: string;
  tags: string[];
  distance?: number;
  userParticipationStatus?: ParticipantStatus | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  icon: string;
  subcategories: { name: string; slug: string; isActive: boolean }[];
  isActive: boolean;
}

export interface Participant {
  _id: string;
  activity?: string;
  user: User;
  status: ParticipantStatus;
  isOrganizer?: boolean;
  profilePhoto?: string;
  joinedAt?: string;
  message?: string;
  createdAt?: string;
}

export interface NotificationItem {
  _id: string;
  sender?: { _id: string; fullName: string; username: string } | null;
  type: string;
  title: string;
  body: string;
  data: {
    connectionId?: string;
    userId?: string;
    activityId?: string;
    conversationId?: string;
    [key: string]: unknown;
  };
  isRead: boolean;
  createdAt: string;
}

export type ConnectionStatus = 'none' | 'pending' | 'accepted' | 'rejected' | 'blocked';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ActivityFilters {
  category?: string;
  status?: string;
  search?: string;
  city?: string;
  locality?: string;
  page?: number;
  limit?: number;
}

export interface PeopleFilters {
  query?: string;
  interests?: string[];
  city?: string;
  locality?: string;
  page?: number;
  limit?: number;
}

/** Profile shape returned by /people/discover with the linked user populated. */
export type PeopleProfile = Omit<UserProfile, 'user'> & {
  user: ProfileUser;
};

export type MessageRequestStatus = 'none' | 'pending' | 'accepted' | 'declined' | 'ignored';

export interface MessageParticipant {
  _id: string;
  fullName: string;
  username: string;
}

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender: MessageParticipant | string;
  content: string;
  type: 'text' | 'image' | 'system';
  imageUrl?: string;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  _id: string;
  type: 'direct' | 'activity_group';
  participants: MessageParticipant[];
  activity?: { _id: string; title: string };
  lastMessage?: ChatMessage;
  lastMessageAt: string;
  unreadCount: number;
  isActive: boolean;
  mode: 'normal' | 'request';
  requestStatus: MessageRequestStatus;
  requestSender?: string;
  isDirect: boolean;
  isConnected: boolean;
  otherUserId: string | null;
  isRequest: boolean;
  canSend: boolean;
  needsResponse: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationDetail {
  conversation: ConversationSummary;
  messages: ChatMessage[];
  meta?: { total: number; page: number; limit: number; pages: number };
}

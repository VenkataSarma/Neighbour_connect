export type AdminRole = 'user' | 'admin';

export type UserStatusFilter = 'all' | 'active' | 'suspended' | 'inactive';

export interface AdminUser {
  _id: string;
  email: string;
  fullName: string;
  username: string;
  role: AdminRole;
  isEmailVerified?: boolean;
}

export interface AdminUserRow extends AdminUser {
  isActive: boolean;
  isSuspended: boolean;
  suspendedReason?: string;
  createdAt: string;
  lastSeen?: string;
}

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

export interface DashboardStats {
  totals: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    newUsersLast7Days: number;
    totalActivities: number;
    activeActivities: number;
    cancelledActivities: number;
    pendingReports: number;
    resolvedReports: number;
    pendingContactMessages: number;
  };
  recentUsers: Array<
    Pick<
      AdminUserRow,
      'fullName' | 'username' | 'email' | 'role' | 'isActive' | 'isSuspended' | 'createdAt'
    >
  >;
}

export type ActivityStatus =
  | 'draft'
  | 'open'
  | 'full'
  | 'cancelled'
  | 'completed'
  | 'expired';

export interface AdminActivity {
  _id: string;
  title: string;
  description?: string;
  status: ActivityStatus;
  date: string;
  city: string;
  locality: string;
  currentParticipants: number;
  maxParticipants: number;
  cancelReason?: string;
  organizer:
    | {
        _id: string;
        fullName: string;
        username: string;
        email?: string;
      }
    | string;
  category:
    | {
        _id: string;
        name: string;
        slug: string;
      }
    | string;
  createdAt: string;
}

export interface AdminCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  icon: string;
  subcategories: Array<{ _id?: string; name: string; slug: string; isActive: boolean }>;
  isActive: boolean;
  sortOrder: number;
  activityCount: number;
  createdAt: string;
}

export type ReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface ReportUserRef {
  _id: string;
  fullName?: string;
  username?: string;
}

export interface ReportActivityRef {
  _id: string;
  title?: string;
}

export interface Report {
  _id: string;
  reporter: ReportUserRef | string;
  reportedUser?: ReportUserRef;
  reportedActivity?: ReportActivityRef;
  reason: string;
  description?: string;
  status: ReportStatus;
  resolution?: string;
  resolvedBy?: ReportUserRef;
  createdAt: string;
  updatedAt: string;
}

export type ContactStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface ContactMessage {
  _id: string;
  name: string;
  email: string;
  description: string;
  status: ContactStatus;
  resolution?: string;
  resolvedBy?: { _id: string; fullName?: string; username?: string; email?: string };
  createdAt: string;
  updatedAt: string;
}

export type AuditTargetType =
  | 'user'
  | 'activity'
  | 'category'
  | 'report'
  | 'contact_message'
  | 'system';

export interface AuditLogActor {
  _id: string;
  fullName?: string;
  username?: string;
  email?: string;
}

export interface AuditLog {
  _id: string;
  actor: AuditLogActor | string;
  actorEmail?: string;
  action: string;
  targetType: AuditTargetType;
  targetId?: string;
  targetLabel?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

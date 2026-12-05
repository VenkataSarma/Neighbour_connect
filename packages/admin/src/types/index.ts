export type AdminRole = 'user' | 'admin';

export interface AdminUser {
  _id: string;
  email: string;
  fullName: string;
  username: string;
  role: AdminRole;
  isEmailVerified?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

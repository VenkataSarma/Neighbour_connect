import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { AccountDetails, ApiResponse, UserPreferences } from '../types';

const unwrap = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export const useAccountDetails = () =>
  useQuery({
    queryKey: ['account'],
    queryFn: async () => unwrap<AccountDetails>(await api.get('/auth/me')),
    retry: false,
  });

export const useUpdatePreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (preferences: UserPreferences) =>
      unwrap<UserPreferences>(await api.put('/auth/preferences', preferences)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['account'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    },
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: async (passwords: { currentPassword: string; newPassword: string }) => {
      const { data } = await api.put('/auth/change-password', passwords);
      return data;
    },
  });

export const useDeleteAccount = () =>
  useMutation({
    mutationFn: async () => {
      const { data } = await api.delete('/auth/account');
      return data;
    },
  });

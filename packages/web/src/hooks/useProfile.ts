import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '../lib/api';
import type {
  ApiResponse,
  Profile,
  ProfileActivities,
  ProfileConnection,
  UserProfile,
} from '../types';

const unwrap = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)?.message;
    return message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const useProfile = (userId?: string | null) =>
  useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => unwrap<Profile>(await api.get(`/profile/${userId}`)),
    enabled: !!userId,
  });

export const useMyProfile = (enabled = true) =>
  useQuery({
    queryKey: ['myProfile'],
    queryFn: async () => unwrap<UserProfile>(await api.get('/profile/me')),
    enabled,
  });

export const useUserActivities = (userId?: string | null) =>
  useQuery({
    queryKey: ['userActivities', userId],
    queryFn: async () => unwrap<ProfileActivities>(await api.get(`/profile/${userId}/activities`)),
    enabled: !!userId,
  });

export const useUserConnections = (userId?: string | null) =>
  useQuery({
    queryKey: ['userConnections', userId],
    queryFn: async () =>
      unwrap<ProfileConnection[]>(await api.get(`/profile/${userId}/connections`)),
    enabled: !!userId,
  });

export const useConnectionStatus = (userId?: string | null) =>
  useQuery({
    queryKey: ['connectionStatus', userId],
    queryFn: async () =>
      unwrap<{ status: string; isRequester?: boolean; connectionId?: string }>(
        await api.get(`/connections/${userId}/status`)
      ),
    enabled: !!userId,
  });

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (updates: Record<string, unknown>) =>
      unwrap<Profile>(await api.put('/profile/me', updates)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    },
  });
};

export const useUpdateProfilePhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('profilePhoto', file);
      return unwrap<{ profilePhoto: string; profile: Profile }>(
        await api.put('/profile/me/photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    },
  });
};

export const useUpdateLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (location: { coordinates: [number, number]; city: string; locality: string }) =>
      unwrap<UserProfile>(await api.put('/profile/me/location', location)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
};

/** Mark the one-time profile setup popup as finished. */
export const useCompleteOnboarding = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap<UserProfile>(await api.put('/profile/me/onboarding/complete')),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
};

export const useUpdatePrivacy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (privacy: {
      isDiscoverable: boolean;
      profileVisibility: UserProfile['profileVisibility'];
    }) => unwrap<UserProfile>(await api.put('/profile/me/privacy', privacy)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
};

export const useSendConnectionRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      api.post(`/connections/${userId}`, { message: '' }),
    onSuccess: (_, userId) => {
      queryClient.invalidateQueries({ queryKey: ['connectionStatus', userId] });
      queryClient.invalidateQueries({ queryKey: ['userConnections', userId] });
    },
  });
};

/** Withdraw a pending request, unconnect, or clear a closed request. */
export const useRemoveConnection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (connectionId: string) =>
      api.delete(`/connections/${connectionId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connectionStatus'] });
      queryClient.invalidateQueries({ queryKey: ['userConnections'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({
        queryKey: ['notifications'],
        refetchType: 'all',
      });
    },
  });
};

/** Notifications carry the connection id, so Accept/Decline can act on it directly. */
export const useRespondToConnectionRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      connectionId,
      action,
    }: {
      connectionId: string;
      action: 'accept' | 'reject';
    }) => api.put(`/connections/${connectionId}/${action}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connectionStatus'] });
      queryClient.invalidateQueries({ queryKey: ['userConnections'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      // refetchType 'all' also refreshes the bell badge when the notifications
      // page is not currently mounted.
      queryClient.invalidateQueries({
        queryKey: ['notifications'],
        refetchType: 'all',
      });
    },
  });
};

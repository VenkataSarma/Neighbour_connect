import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type {
  ApiResponse,
  Profile,
  ProfileActivities,
  ProfileConnection,
  ProfileUser,
  UserProfile,
} from '../types';

const unwrap = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export const useProfile = (userId?: string | null) =>
  useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => unwrap<Profile>(await api.get(`/profile/${userId}`)),
    enabled: !!userId,
  });

export const useMyProfile = (enabled = true) =>
  useQuery({
    queryKey: ['myProfile'],
    queryFn: async () => unwrap<Profile>(await api.get('/profile/me')),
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
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
};

export interface LocalImageAsset {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

export const useUpdateProfilePhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (asset: LocalImageAsset) => {
      const formData = new FormData();
      formData.append('profilePhoto', {
        uri: asset.uri,
        name: asset.name,
        type: asset.type,
      } as unknown as Blob);
      return unwrap<{ profilePhoto: string; profile: Profile }>(
        await api.put('/profile/me/photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    },
  });
};

export const useUpdateLocation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (location: {
      coordinates: [number, number];
      city: string;
      locality: string;
    }) => unwrap<UserProfile>(await api.put('/profile/me/location', location)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
};

export const useCompleteOnboarding = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrap<Profile>(await api.put('/profile/me/onboarding/complete')),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['account'] });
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
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['account'] });
    },
  });
};

export const useSendConnectionRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => api.post(`/connections/${userId}`, { message: '' }),
    onSuccess: (_data, userId) => {
      void queryClient.invalidateQueries({ queryKey: ['connectionStatus', userId] });
      void queryClient.invalidateQueries({ queryKey: ['userConnections'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

/** Withdraw a pending request, unconnect, or clear a closed request. */
export const useRemoveConnection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (connectionId: string) => api.delete(`/connections/${connectionId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['connectionStatus'] });
      void queryClient.invalidateQueries({ queryKey: ['userConnections'] });
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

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
      void queryClient.invalidateQueries({ queryKey: ['connectionStatus'] });
      void queryClient.invalidateQueries({ queryKey: ['userConnections'] });
      void queryClient.invalidateQueries({ queryKey: ['profile'] });
      void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
};

export type { ProfileUser };
export { unwrap };

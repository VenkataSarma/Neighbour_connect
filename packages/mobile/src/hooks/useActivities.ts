import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { Activity, ActivityFilters, ApiResponse, Category, Participant } from '../types';

const unwrap = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/categories');
      return (data.data ?? []) as Category[];
    },
    staleTime: Infinity,
    retry: 1,
  });

export const useActivities = (filters: ActivityFilters = {}) =>
  useQuery({
    queryKey: ['activities', filters],
    queryFn: async () => {
      const { data } = await api.get('/activities', { params: filters });
      return data as ApiResponse<Activity[]>;
    },
  });

export const useTodayActivities = () =>
  useQuery({
    queryKey: ['activities', 'today'],
    queryFn: async () => {
      const { data } = await api.get('/activities/today');
      return (data.data ?? []) as Activity[];
    },
  });

export const useNearbyActivities = (coordinates?: [number, number] | null) =>
  useQuery({
    queryKey: ['activities', 'nearby', coordinates],
    enabled: !!coordinates,
    queryFn: async () => {
      const { data } = await api.get('/activities/nearby', {
        params: {
          longitude: coordinates?.[0],
          latitude: coordinates?.[1],
          radius: 10000,
        },
      });
      return (data.data ?? []) as Activity[];
    },
  });

export const useActivity = (id?: string | null) =>
  useQuery({
    queryKey: ['activity', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get(`/activities/${id}`);
      return data as ApiResponse<Activity>;
    },
  });

export const useActivityParticipants = (id?: string | null) =>
  useQuery({
    queryKey: ['activityParticipants', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get(`/activities/${id}/participants`);
      return (data.data ?? []) as Participant[];
    },
  });

const invalidateActivityData = (
  queryClient: ReturnType<typeof useQueryClient>,
  activityId?: string
) => {
  if (activityId) {
    void queryClient.invalidateQueries({ queryKey: ['activity', activityId] });
    void queryClient.invalidateQueries({ queryKey: ['activityParticipants', activityId] });
    void queryClient.invalidateQueries({ queryKey: ['activityPendingRequests', activityId] });
  }
  void queryClient.invalidateQueries({ queryKey: ['activities'] });
  void queryClient.invalidateQueries({ queryKey: ['myProfile'] });
  void queryClient.invalidateQueries({ queryKey: ['profile'] });
  void queryClient.invalidateQueries({ queryKey: ['userActivities'] });
};

export const useCreateActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityData: FormData | Record<string, unknown>) => {
      const config =
        activityData instanceof FormData
          ? { headers: { 'Content-Type': 'multipart/form-data' } }
          : {};
      const { data } = await api.post('/activities', activityData, config);
      return data as ApiResponse<Activity>;
    },
    onSuccess: () => invalidateActivityData(queryClient),
  });
};

export const useUpdateActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data: activityData,
    }: {
      id: string;
      data: FormData | Record<string, unknown>;
    }) => {
      const config =
        activityData instanceof FormData
          ? { headers: { 'Content-Type': 'multipart/form-data' } }
          : {};
      const { data } = await api.put(`/activities/${id}`, activityData, config);
      return data as ApiResponse<Activity>;
    },
    onSuccess: (_data, variables) => invalidateActivityData(queryClient, variables.id),
  });
};

export const useDeleteActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityId: string) => {
      const { data } = await api.delete(`/activities/${activityId}`);
      return data;
    },
    onSuccess: (_data, activityId) => {
      queryClient.removeQueries({ queryKey: ['activity', activityId] });
      queryClient.removeQueries({ queryKey: ['activityParticipants', activityId] });
      invalidateActivityData(queryClient);
    },
  });
};

export const useJoinActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityId: string) => {
      const { data } = await api.post(`/activities/${activityId}/join`);
      return data;
    },
    onSuccess: (_data, activityId) => invalidateActivityData(queryClient, activityId),
  });
};

export const useLeaveActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityId: string) => {
      const { data } = await api.post(`/activities/${activityId}/leave`);
      return data;
    },
    onSuccess: (_data, activityId) => invalidateActivityData(queryClient, activityId),
  });
};

export const useCancelActivityRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityId: string) => {
      const { data } = await api.post(`/activities/${activityId}/cancel-request`);
      return data;
    },
    onSuccess: (_data, activityId) => invalidateActivityData(queryClient, activityId),
  });
};

export const useCancelActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityId: string) => {
      const { data } = await api.post(`/activities/${activityId}/cancel`);
      return data;
    },
    onSuccess: (_data, activityId) => invalidateActivityData(queryClient, activityId),
  });
};

export const useRemoveActivityParticipant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ activityId, userId }: { activityId: string; userId: string }) => {
      const { data } = await api.delete(`/activities/${activityId}/participants/${userId}`);
      return data;
    },
    onSuccess: (_data, variables) => invalidateActivityData(queryClient, variables.activityId),
  });
};

export const usePendingActivityRequests = (id?: string | null, enabled = true) =>
  useQuery({
    queryKey: ['activityPendingRequests', id],
    enabled: !!id && enabled,
    queryFn: async () => {
      const { data } = await api.get(`/activities/${id}/pending-requests`);
      return (data.data ?? []) as Participant[];
    },
  });

export const useRespondToActivityRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      activityId,
      userId,
      action,
    }: {
      activityId: string;
      userId: string;
      action: 'approve' | 'reject';
    }) => {
      const { data } = await api.put(`/activities/${activityId}/participants/${userId}/${action}`);
      return data;
    },
    onSuccess: (_data, variables) => {
      invalidateActivityData(queryClient, variables.activityId);
      void queryClient.invalidateQueries({
        queryKey: ['activityPendingRequests', variables.activityId],
      });
    },
  });
};

export { unwrap };

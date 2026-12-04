import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import type { Category, Participant } from '../types';

/** Categories rarely change, so fetch them once and reuse the cached copy. */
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

export const useActivities = (filters: any) => {
  return useQuery({
    queryKey: ['activities', filters],
    queryFn: async () => {
      const { data } = await api.get('/activities', { params: filters });
      return data;
    },
  });
};

export const useActivity = (id: string) => {
  return useQuery({
    queryKey: ['activity', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get(`/activities/${id}`);
      return data;
    },
  });
};

export const useActivityParticipants = (id: string) =>
  useQuery({
    queryKey: ['activityParticipants', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get(`/activities/${id}/participants`);
      return (data.data ?? []) as Participant[];
    },
  });

export const useCreateActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityData: FormData | Record<string, unknown>) => {
      // The shared api client defaults to JSON, so multipart must be explicit.
      const config = activityData instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : {};
      const { data } = await api.post('/activities', activityData, config);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      // Dashboard's "Activities Created" stat comes from this profile resource.
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    },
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
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activity', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['activityParticipants', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['userActivities'] });
    },
  });
};

export const useDeleteActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (activityId: string) => {
      const { data } = await api.delete(`/activities/${activityId}`);
      return data;
    },
    onSuccess: (_, activityId) => {
      queryClient.removeQueries({ queryKey: ['activity', activityId] });
      queryClient.removeQueries({ queryKey: ['activityParticipants', activityId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      // Deleting rolls back the organizer's "Activities Created" stat.
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    },
  });
};

export const useJoinActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ activityId }: { activityId: string }) => {
      const { data } = await api.post(`/activities/${activityId}/join`);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activity', variables.activityId] });
      queryClient.invalidateQueries({ queryKey: ['activityParticipants', variables.activityId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      // Profile stores joined activities as history for future recommendations.
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['userActivities'] });
    },
  });
};

export const useLeaveActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ activityId }: { activityId: string }) => {
      const { data } = await api.post(`/activities/${activityId}/leave`);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['activity', variables.activityId] });
      queryClient.invalidateQueries({ queryKey: ['activityParticipants', variables.activityId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['userActivities'] });
    },
  });
};

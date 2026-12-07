import { keepPreviousData, useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import type { ApiResponse, PeopleFilters, PeopleProfile } from '../types';

export const usePeople = (filters: PeopleFilters) =>
  useQuery({
    queryKey: ['people', filters],
    queryFn: async () => {
      const params: Record<string, unknown> = {
        page: filters.page ?? 1,
        limit: filters.limit ?? 20,
      };
      if (filters.query) params.query = filters.query;
      if (filters.city) params.city = filters.city;
      if (filters.locality) params.locality = filters.locality;
      if (filters.interests && filters.interests.length) params.interests = filters.interests;

      const { data } = await api.get('/people/discover', { params });
      return data as ApiResponse<PeopleProfile[]>;
    },
    placeholderData: keepPreviousData,
  });

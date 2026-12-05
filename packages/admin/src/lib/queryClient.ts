import { QueryClient } from '@tanstack/react-query';

/**
 * Shared React Query client for the admin app. A short staleTime keeps tables
 * feeling live without hammering the API on every focus change.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

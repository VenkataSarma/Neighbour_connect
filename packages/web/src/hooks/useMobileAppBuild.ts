import { useQuery } from '@tanstack/react-query';
import {
  MOBILE_RELEASE_TAG,
  MOBILE_REPO,
  fetchMobileBuild,
} from '../lib/mobileApp';

/**
 * Looks up the published Android build. Cached for ten minutes so navigating
 * around the site doesn't hit the GitHub API on every render.
 */
export const useMobileAppBuild = () =>
  useQuery({
    queryKey: ['mobile-app-build', MOBILE_REPO, MOBILE_RELEASE_TAG],
    queryFn: fetchMobileBuild,
    staleTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

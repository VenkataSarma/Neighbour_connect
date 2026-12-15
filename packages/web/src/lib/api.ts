import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

/** Socket.IO connects to the server root, not the REST /api/v1 prefix. */
export const getSocketUrl = (): string => API_BASE_URL.replace(/\/api\/v1\/?$/, '');

/** Turn a stored path like /profile/123/photo into a full backend URL for <img>. */
export const resolveAssetUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;
  if (/^(https?:\/\/|data:|blob:)/.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Fired after a successful silent refresh so the React auth state can update. */
export const AUTH_TOKEN_REFRESHED_EVENT = 'auth:token-refreshed';
/** Fired when the refresh token is rejected and local credentials are cleared. */
export const AUTH_LOGGED_OUT_EVENT = 'auth:logged-out';
/** Fired when a verified-email-only action is blocked by the server. */
export const EMAIL_VERIFICATION_REQUIRED_EVENT = 'auth:email-verification-required';

const clearStoredAuth = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

// Several requests can fail with 401 at the same time. Share one refresh call
// instead of firing one per request and exhausting the auth rate limit.
let refreshRequest: Promise<string> | null = null;

const REFRESH_LOCK = 'neighbourhood-connect:auth-refresh';

/**
 * Refresh tokens are rotated, so two tabs refreshing at the same moment would
 * make one of them look like a replayed token. The Web Locks API serializes the
 * refresh across tabs; the second tab then reads the freshly rotated token from
 * the shared localStorage. Older browsers simply skip the lock.
 */
const withRefreshLock = <T>(task: () => Promise<T>): Promise<T> => {
  const locks = (
    navigator as Navigator & {
      locks?: {
        request: <R>(name: string, callback: () => Promise<R>) => Promise<R>;
      };
    }
  ).locks;

  return locks ? locks.request<T>(REFRESH_LOCK, task) : task();
};

export const refreshAccessToken = (): Promise<string> => {
  if (!refreshRequest) {
    refreshRequest = withRefreshLock(async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token available');

      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, { refreshToken });
      const accessToken = data?.data?.accessToken;
      const rotatedRefreshToken = data?.data?.refreshToken;

      if (!accessToken) throw new Error('Invalid refresh token response');

      // Refresh tokens are rotated on every use; the old one is now dead.
      localStorage.setItem('accessToken', accessToken);
      if (rotatedRefreshToken) {
        localStorage.setItem('refreshToken', rotatedRefreshToken);
      }

      // Keep the in-memory React state in sync with localStorage.
      window.dispatchEvent(
        new CustomEvent(AUTH_TOKEN_REFRESHED_EVENT, { detail: { accessToken } })
      );

      return accessToken as string;
    }).finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
};

const authEndpoints = [
  '/auth/login',
  '/auth/google',
  '/auth/register',
  '/auth/logout',
  '/auth/refresh-token',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url ?? '';

    // The server blocks unverified accounts with a machine-readable code so the
    // UI can reopen the verification prompt instead of showing a generic error.
    const blockedForVerification =
      error.response?.status === 403 &&
      Array.isArray(error.response?.data?.errors) &&
      error.response.data.errors.some(
        (item: { code?: string }) => item?.code === 'EMAIL_NOT_VERIFIED'
      );

    if (blockedForVerification) {
      window.dispatchEvent(new Event(EMAIL_VERIFICATION_REQUIRED_EVENT));
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !authEndpoints.some((endpoint) => url.includes(endpoint))
    ) {
      originalRequest._retry = true;
      try {
        const accessToken = await refreshAccessToken();
        originalRequest.headers = {
          ...(originalRequest.headers ?? {}),
          Authorization: `Bearer ${accessToken}`,
        };
        return api(originalRequest);
      } catch (refreshError) {
        const status = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined;

        // Only a rejected/missing refresh token should end the session. Rate
        // limits and server errors should leave the user logged in.
        const noRefreshToken = !localStorage.getItem('refreshToken');
        if (status === 401 || status === 400 || noRefreshToken) {
          clearStoredAuth();
          window.dispatchEvent(new Event(AUTH_LOGGED_OUT_EVENT));
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

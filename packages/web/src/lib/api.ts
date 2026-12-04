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

// Several requests can fail with 401 at the same time. Share one refresh call
// instead of firing one per request and exhausting the auth rate limit.
let refreshRequest: Promise<string> | null = null;

const refreshAccessToken = (): Promise<string> => {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token available');

      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, { refreshToken });
      const accessToken = data?.data?.accessToken;
      if (!accessToken) throw new Error('Invalid refresh token response');

      localStorage.setItem('accessToken', accessToken);
      return accessToken as string;
    })().finally(() => {
      refreshRequest = null;
    });
  }
  return refreshRequest;
};

const authEndpoints = [
  '/auth/login',
  '/auth/register',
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

        // Only a rejected refresh token should end the session. Rate limits and
        // server errors should leave the user logged in.
        if (status === 401 || status === 400) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

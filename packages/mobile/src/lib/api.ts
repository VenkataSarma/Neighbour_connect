import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * The REST API base. Override it with EXPO_PUBLIC_API_URL when running on a
 * physical device (localhost points at the phone itself, not your computer).
 */
const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

export { API_BASE_URL };

/** Socket.IO connects to the server root, not the REST /api/v1 prefix. */
export const getSocketUrl = (): string => API_BASE_URL.replace(/\/api\/v1\/?$/, '');

/** Turn a stored path like /profile/123/photo into a full backend URL for <Image>. */
export const resolveAssetUrl = (path?: string | null): string | undefined => {
  if (!path) return undefined;
  if (/^(https?:\/\/|data:|blob:|file:)/.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'authUser';

const isWeb = Platform.OS === 'web';

const storage = {
  async getItem(key: string): Promise<string | null> {
    if (isWeb) {
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    }
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (isWeb) {
      try {
        globalThis.localStorage?.setItem(key, value);
      } catch {
        // Ignore storage failures; the in-memory token still works this session.
      }
      return;
    }
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Ignore storage failures; the in-memory token still works this session.
    }
  },
  async removeItem(key: string): Promise<void> {
    if (isWeb) {
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        // no-op
      }
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // no-op
    }
  },
};

let accessToken: string | null = null;
let refreshToken: string | null = null;
let hydrated = false;
let hydration: Promise<void> | null = null;

export const hydrateTokens = async (): Promise<void> => {
  if (hydrated) return;
  if (!hydration) {
    hydration = (async () => {
      accessToken = await storage.getItem(ACCESS_TOKEN_KEY);
      refreshToken = await storage.getItem(REFRESH_TOKEN_KEY);
      hydrated = true;
    })();
  }
  return hydration;
};

export const getStoredAccessToken = (): string | null => accessToken;
export const getStoredRefreshToken = (): string | null => refreshToken;

export const setSessionTokens = async (
  nextAccessToken: string,
  nextRefreshToken?: string | null
): Promise<void> => {
  accessToken = nextAccessToken;
  await storage.setItem(ACCESS_TOKEN_KEY, nextAccessToken);
  if (nextRefreshToken) {
    refreshToken = nextRefreshToken;
    await storage.setItem(REFRESH_TOKEN_KEY, nextRefreshToken);
  }
};

export const clearSessionTokens = async (): Promise<void> => {
  accessToken = null;
  refreshToken = null;
  await Promise.all([
    storage.removeItem(ACCESS_TOKEN_KEY),
    storage.removeItem(REFRESH_TOKEN_KEY),
    storage.removeItem(USER_KEY),
  ]);
};

export const getStoredUser = async <T>(): Promise<T | null> => {
  const raw = await storage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

export const setStoredUser = async (user: unknown): Promise<void> => {
  await storage.setItem(USER_KEY, JSON.stringify(user));
};

export type AuthEvent =
  | { type: 'token-refreshed'; accessToken: string }
  | { type: 'logged-out' }
  | { type: 'email-verification-required' };

const authListeners = new Set<(event: AuthEvent) => void>();

export const subscribeToAuthEvents = (listener: (event: AuthEvent) => void): (() => void) => {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
};

const emitAuthEvent = (event: AuthEvent): void => {
  authListeners.forEach((listener) => listener(event));
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  await hydrateTokens();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

const isPublicAuthRequest = (url?: string): boolean =>
  !!url && PUBLIC_AUTH_PATHS.some((path) => url.includes(path));

interface RetryableRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshInFlight: Promise<string> | null = null;

/** Shared silent refresh. Rotates the refresh token and notifies the auth store. */
export const refreshAccessToken = async (): Promise<string> => {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    await hydrateTokens();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {
        refreshToken,
      });
      const payload = response.data?.data ?? {};
      if (!payload.accessToken) {
        throw new Error('Invalid refresh token response');
      }

      await setSessionTokens(payload.accessToken, payload.refreshToken ?? refreshToken);
      emitAuthEvent({ type: 'token-refreshed', accessToken: payload.accessToken });
      return payload.accessToken as string;
    } catch (error) {
      await clearSessionTokens();
      emitAuthEvent({ type: 'logged-out' });
      throw error;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequest | undefined;

    const errorCode = (
      error.response?.data as { errors?: { code?: string }[] } | undefined
    )?.errors?.[0]?.code;
    if (error.response?.status === 403 && errorCode === 'EMAIL_NOT_VERIFIED') {
      // The server rejected a gated action. Surface it so the app can reopen
      // the verification prompt instead of only showing a generic error.
      emitAuthEvent({ type: 'email-verification-required' });
    }

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthRequest(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        const nextAccessToken = await refreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
        return api(originalRequest);
      } catch {
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

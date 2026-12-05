import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import api, {
  AUTH_LOGGED_OUT_EVENT,
  AUTH_TOKEN_REFRESHED_EVENT,
} from '../lib/api';
import type { AdminUser } from '../types';

interface AuthContextType {
  user: AdminUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: AdminUser, accessToken: string, refreshToken: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearStoredAuth = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const login = useCallback(
    (userData: AdminUser, token: string, refreshToken: string) => {
      setUser(userData);
      setAccessToken(token);
      localStorage.setItem('accessToken', token);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(userData));
    },
    []
  );

  const logout = useCallback(async () => {
    // Capture the token, then clear local state immediately so the UI never
    // waits on the network. The server-side session is revoked right after.
    const refreshToken = localStorage.getItem('refreshToken');

    setUser(null);
    setAccessToken(null);
    clearStoredAuth();

    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken });
      } catch {
        // Network/server failure should never block a local logout.
      }
    }
  }, []);

  // On boot, restore the session but verify it with the server. The stored role
  // is only a hint; the backend is the source of truth for admin access.
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const storedToken = localStorage.getItem('accessToken');
      const storedUser = localStorage.getItem('user');

      if (!storedToken || !storedUser) {
        setIsLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(storedUser) as AdminUser;
        setUser(parsed);
        setAccessToken(storedToken);

        const { data } = await api.get('/auth/me');
        const freshUser = data?.data?.user as AdminUser | undefined;

        if (cancelled) return;

        if (!freshUser || freshUser.role !== 'admin') {
          clearStoredAuth();
          setUser(null);
          setAccessToken(null);
          return;
        }

        setUser(freshUser);
        localStorage.setItem('user', JSON.stringify(freshUser));
      } catch {
        if (cancelled) return;
        clearStoredAuth();
        setUser(null);
        setAccessToken(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  // The axios layer silently refreshes access tokens and can force a logout when
  // the refresh token is rejected. Mirror both events into React state.
  useEffect(() => {
    const handleRefreshed = (event: Event) => {
      const token = (event as CustomEvent<{ accessToken?: string }>).detail
        ?.accessToken;
      if (token) setAccessToken(token);
    };

    const handleLoggedOut = () => {
      setUser(null);
      setAccessToken(null);
    };

    window.addEventListener(AUTH_TOKEN_REFRESHED_EVENT, handleRefreshed);
    window.addEventListener(AUTH_LOGGED_OUT_EVENT, handleLoggedOut);

    return () => {
      window.removeEventListener(AUTH_TOKEN_REFRESHED_EVENT, handleRefreshed);
      window.removeEventListener(AUTH_LOGGED_OUT_EVENT, handleLoggedOut);
    };
  }, []);

  const isAuthenticated = !!user && !!accessToken && user.role === 'admin';

  return (
    <AuthContext.Provider
      value={{ user, accessToken, isAuthenticated, isLoading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

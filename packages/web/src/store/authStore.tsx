import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '../types';
import { queryClient } from '../lib/queryClient';
import api, { AUTH_LOGGED_OUT_EVENT, AUTH_TOKEN_REFRESHED_EVENT } from '../lib/api';

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User, token: string, refreshToken?: string) => void;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearStoredAuth = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        setAccessToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (error) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
      }
    }

    setIsLoading(false);
  }, []);

  // The axios layer silently refreshes access tokens and can force a logout when
  // the refresh token is rejected. Mirror both events into React state.
  useEffect(() => {
    const handleRefreshed = (event: Event) => {
      const token = (event as CustomEvent<{ accessToken?: string }>).detail?.accessToken;
      if (token) setAccessToken(token);
    };

    const handleLoggedOut = () => {
      queryClient.clear();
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

  const login = (userData: User, token: string, refreshToken?: string) => {
    queryClient.clear();
    setUser(userData);
    setAccessToken(token);
    localStorage.setItem('accessToken', token);
    localStorage.setItem('user', JSON.stringify(userData));
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    }
  };

  const logout = async () => {
    // Capture the token, then clear local state immediately so the UI never
    // waits on the network. The server-side session is revoked right after.
    const refreshToken = localStorage.getItem('refreshToken');

    queryClient.clear();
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
  };

  const updateUser = (userData: User) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const isAuthenticated = !!user && !!accessToken;

  return (
    <AuthContext.Provider value={{ user, accessToken, isAuthenticated, isLoading, login, logout, updateUser }}>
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

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import api, {
  clearSessionTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredUser,
  hydrateTokens,
  setSessionTokens,
  setStoredUser,
  subscribeToAuthEvents,
} from '../lib/api';
import { queryClient } from '../lib/queryClient';
import type { AccountDetails, User } from '../types';

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User, accessToken: string, refreshToken?: string | null) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mergeAccount = (account: AccountDetails): User => ({
  ...account.user,
  profile: account.profile ?? account.user.profile,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyAccount = useCallback(async (nextUser: User) => {
    setUser(nextUser);
    await setStoredUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    const account = data?.data as AccountDetails | undefined;
    if (!account?.user) return;
    await applyAccount(mergeAccount(account));
    setAccessToken(getStoredAccessToken());
  }, [applyAccount]);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        await hydrateTokens();
        const token = getStoredAccessToken();
        const cached = await getStoredUser<User>();

        if (!token) {
          if (cached) await clearSessionTokens();
          return;
        }

        if (cancelled) return;
        setAccessToken(token);
        if (cached) setUser(cached);

        try {
          const { data } = await api.get('/auth/me');
          const account = data?.data as AccountDetails | undefined;
          if (!cancelled && account?.user) {
            await applyAccount(mergeAccount(account));
            setAccessToken(getStoredAccessToken());
          }
        } catch {
          // The axios layer refreshes expired tokens. If it could not, it has
          // already cleared storage and emitted a logout event; otherwise this
          // was a transient network failure and the cached user can stay.
          if (!getStoredAccessToken()) {
            setUser(null);
            setAccessToken(null);
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void bootstrap();

    const unsubscribe = subscribeToAuthEvents((event) => {
      if (event.type === 'token-refreshed') {
        setAccessToken(event.accessToken);
      } else if (event.type === 'logged-out') {
        queryClient.clear();
        setUser(null);
        setAccessToken(null);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [applyAccount]);

  const login = useCallback(
    async (nextUser: User, nextAccessToken: string, nextRefreshToken?: string | null) => {
      queryClient.clear();
      await setSessionTokens(nextAccessToken, nextRefreshToken ?? undefined);
      await applyAccount(nextUser);
      setAccessToken(nextAccessToken);
    },
    [applyAccount]
  );

  const logout = useCallback(async () => {
    const token = getStoredRefreshToken();

    queryClient.clear();
    setUser(null);
    setAccessToken(null);
    await clearSessionTokens();

    if (token) {
      try {
        await api.post('/auth/logout', { refreshToken: token });
      } catch {
        // A failed server logout must never block the local logout.
      }
    }
  }, []);

  const updateUser = useCallback((nextUser: User) => {
    setUser(nextUser);
    void setStoredUser(nextUser);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      accessToken,
      isAuthenticated: !!user && !!accessToken,
      isLoading,
      login,
      logout,
      updateUser,
      refreshUser,
    }),
    [user, accessToken, isLoading, login, logout, updateUser, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

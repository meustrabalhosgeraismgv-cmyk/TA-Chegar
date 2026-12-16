import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import api from './api';

export type Role = 'client' | 'agent' | 'operator' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  accountType: string;
  city: string;
  province?: string;
  municipality?: string;
  neighborhood?: string;
  storeName?: string;
  address?: string;
  documentNumber?: string;
  photo?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  setSession: (token: string, user: AuthUser) => void;
  updateUser: (user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  loading: true,
  setSession: () => undefined,
  updateUser: () => undefined,
  logout: () => undefined,
});

const readStoredUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem('tce_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('tce_token'));
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<{ user: AuthUser }>('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem('tce_user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('tce_token');
        localStorage.removeItem('tce_user');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      setSession: (nextToken, nextUser) => {
        localStorage.setItem('tce_token', nextToken);
        localStorage.setItem('tce_user', JSON.stringify(nextUser));
        setToken(nextToken);
        setUser(nextUser);
      },
      updateUser: (nextUser) => {
        localStorage.setItem('tce_user', JSON.stringify(nextUser));
        setUser(nextUser);
      },
      logout: () => {
        localStorage.removeItem('tce_token');
        localStorage.removeItem('tce_user');
        setToken(null);
        setUser(null);
      },
    }),
    [user, token, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

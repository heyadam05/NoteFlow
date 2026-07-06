import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, json } from '../lib/api';
import type { User } from '../shared/types';

interface AuthValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ user: User }>('/auth/me')
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);
  const value = useMemo<AuthValue>(
    () => ({
      user,
      loading,
      login: async (email, password) => {
        const result = await api<{ user: User }>('/auth/login', {
          method: 'POST',
          ...json({ email, password }),
        });
        setUser(result.user);
      },
      register: async (name, email, password) => {
        const result = await api<{ user: User }>('/auth/register', {
          method: 'POST',
          ...json({ name, email, password }),
        });
        setUser(result.user);
      },
      logout: async () => {
        await api('/auth/logout', { method: 'POST' });
        setUser(null);
      },
    }),
    [loading, user],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getApiClient, setAccessToken, clearAccessToken, type ApiClient } from '@/lib/api';

interface User {
  id: string;
  email: string;
  name?: string;
  emailVerifiedAt?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const fetchUser = async () => {
    try {
      const api = getApiClient();
      const response = await api.auth.me();
      if (response.data) {
        setUser(response.data as User);
      }
    } catch {
      setUser(null);
      clearAccessToken();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const login = async (email: string, password: string) => {
    const api = getApiClient();
    const response = await api.auth.login({ email, password });

    if (response.data?.accessToken) {
      setAccessToken(response.data.accessToken);
      await fetchUser();
      router.push('/dashboard');
    }
  };

  const register = async (email: string, password: string, name?: string) => {
    const api = getApiClient();
    await api.auth.register({ email, password, name });
    router.push('/login?registered=true');
  };

  const logout = async () => {
    try {
      const api = getApiClient();
      await api.auth.logout();
    } finally {
      clearAccessToken();
      setUser(null);
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refetch: fetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

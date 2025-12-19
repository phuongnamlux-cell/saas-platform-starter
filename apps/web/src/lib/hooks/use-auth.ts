'use client';

import { useState, useEffect, useCallback } from 'react';
import { api, setAccessToken, clearAccessToken, type UserProfile, type LoginRequest, type RegisterRequest } from '../api';

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const fetchUser = useCallback(async () => {
    try {
      const user = await api.auth.me();
      setState({ user, isLoading: false, isAuthenticated: true });
    } catch {
      setState({ user: null, isLoading: false, isAuthenticated: false });
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = useCallback(async (data: LoginRequest) => {
    const tokens = await api.auth.login(data);
    setAccessToken(tokens.accessToken);
    await fetchUser();
    return tokens;
  }, [fetchUser]);

  const register = useCallback(async (data: RegisterRequest) => {
    const result = await api.auth.register(data);
    return result;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      clearAccessToken();
      setState({ user: null, isLoading: false, isAuthenticated: false });
    }
  }, []);

  const refresh = useCallback(async (refreshToken: string) => {
    const tokens = await api.auth.refresh({ refreshToken });
    setAccessToken(tokens.accessToken);
    await fetchUser();
    return tokens;
  }, [fetchUser]);

  return {
    ...state,
    login,
    register,
    logout,
    refresh,
    refetch: fetchUser,
  };
}

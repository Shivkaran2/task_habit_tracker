import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { loadAuthState, saveAuthState, clearAuthState } from '../storage/cache';
import { AuthState } from '../types/auth';
import { loginRequest, signupRequest, verifyEmailRequest } from '../api/auth.api';

interface AuthContextValue {
  auth: AuthState;
  loading: boolean;
  error: string | null;
  isInitialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  verifyEmail: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const getApiErrorMessage = (fallback: string, err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const message = err.response?.data?.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }
  return fallback;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }): JSX.Element => {
  const queryClient = useQueryClient();
  const [auth, setAuth] = useState<AuthState>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load auth state on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedAuth = await loadAuthState();
        setAuth(savedAuth);
      } catch (err) {
        console.error('Failed to load auth state:', err);
        setAuth({});
      } finally {
        setIsInitialized(true);
      }
    };
    initAuth();
  }, []);

  // Save auth state whenever it changes
  useEffect(() => {
    if (!isInitialized) return; // Don't save during initial load
    if (auth.token) {
      saveAuthState(auth).catch((err) => console.error('Failed to save auth state:', err));
    }
  }, [auth, isInitialized]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await loginRequest({ email, password });
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      queryClient.removeQueries({ queryKey: ['tasks'] });
      queryClient.removeQueries({ queryKey: ['habits'] });
      const state = { token: data.token, email };
      setAuth(state);
      await saveAuthState(state);
    } catch (err) {
      setError(getApiErrorMessage('Unable to login. Check credentials and verification status.', err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      await signupRequest({ name, email, password });
    } catch (err) {
      setError(getApiErrorMessage('Unable to sign up. Try again with a different email.', err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      await verifyEmailRequest(token);
    } catch (err) {
      setError('Unable to verify email. Token may be invalid or expired.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await queryClient.cancelQueries({ queryKey: ['tasks'] });
    await queryClient.cancelQueries({ queryKey: ['habits'] });
    queryClient.removeQueries({ queryKey: ['tasks'] });
    queryClient.removeQueries({ queryKey: ['habits'] });
    await clearAuthState();
    setAuth({});
  };

  const value = useMemo(
    () => ({ auth, loading, error, isInitialized, login, signup, verifyEmail, logout }),
    [auth, loading, error, isInitialized]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
};

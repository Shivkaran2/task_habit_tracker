import { useState, useEffect } from 'react';
import { saveAuthState, clearAuthState, loadAuthState } from '../storage/cache';
import { loginRequest, signupRequest, verifyEmailRequest } from '../api/auth.api';
import { AuthState } from '../types/auth';

export const useAuth = () => {
  const [auth, setAuth] = useState<AuthState>(loadAuthState());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (auth.token) {
      saveAuthState(auth);
    }
  }, [auth]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await loginRequest({ email, password });
      const state = { token: data.token, email };
      setAuth(state);
      saveAuthState(state);
    } catch (err) {
      setError('Unable to login. Check credentials and verification status.');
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
      setError('Unable to sign up. Try again with a different email.');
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

  const logout = () => {
    setAuth({});
    clearAuthState();
  };

  return { auth, login, signup, verifyEmail, logout, loading, error };
};

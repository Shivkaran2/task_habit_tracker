import { api } from './api';

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const signupRequest = async (payload: SignupPayload) => {
  const response = await api.post('/auth/signup', payload);
  return response.data;
};

export const loginRequest = async (payload: LoginPayload) => {
  const response = await api.post('/auth/login', payload);
  return response.data;
};

export const verifyEmailRequest = async (token: string) => {
  const response = await api.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);
  return response.data;
};

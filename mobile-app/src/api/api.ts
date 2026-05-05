import Constants from 'expo-constants';
import axios from 'axios';
import { loadAuthState } from '../storage/cache';

const backendUrl = Constants.expoConfig?.extra?.backendUrl ?? 'http://localhost:4000';

export const api = axios.create({
  baseURL: backendUrl,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Use async request interceptor to load token from storage
api.interceptors.request.use(async (config) => {
  try {
    const auth = await loadAuthState();
    if (auth.token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${auth.token}`;
    }
  } catch (error) {
    console.error('Error loading auth state in interceptor:', error);
  }
  return config;
});

export const isAuthError = (error: unknown): boolean => {
  return axios.isAxiosError(error) && error.response?.status === 401;
};

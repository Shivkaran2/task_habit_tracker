import Constants from 'expo-constants';
import axios from 'axios';
import { loadAuthState } from '../storage/cache';

const resolveBackendUrl = (): string => {
  const configuredUrl = Constants.expoConfig?.extra?.backendUrl as string | undefined;

  // If a concrete URL is configured (and not Android-emulator-only host), use it.
  if (configuredUrl && !configuredUrl.includes('10.0.2.2')) {
    return configuredUrl;
  }

  // In Expo Go/dev mode, derive machine LAN host from hostUri/debuggerHost.
  const hostUri =
    (Constants.expoConfig?.hostUri as string | undefined) ??
    ((Constants as unknown as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost);

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:4000`;
    }
  }

  // Fallback to configured value (useful for Android emulator) or localhost.
  return configuredUrl ?? 'http://localhost:4000';
};

const backendUrl = resolveBackendUrl();

// eslint-disable-next-line no-console
console.log(`[API] Using backend URL: ${backendUrl}`);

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

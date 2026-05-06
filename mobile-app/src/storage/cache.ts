import { getItem, setItem, removeItem } from '../utils/storage';

export interface LocalAuthState {
  token?: string;
  email?: string;
}

const AUTH_KEY = 'authState';

export const loadAuthState = async (): Promise<LocalAuthState> => {
  return (await getItem<LocalAuthState>(AUTH_KEY)) ?? {};
};

export const saveAuthState = async (state: LocalAuthState): Promise<void> => {
  await setItem(AUTH_KEY, state);
};

export const clearAuthState = async (): Promise<void> => {
  await removeItem(AUTH_KEY);
};

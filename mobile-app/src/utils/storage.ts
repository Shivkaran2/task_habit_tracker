import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Set an item in AsyncStorage
 * Automatically JSON stringifies complex objects
 */
export const setItem = async (key: string, value: any): Promise<void> => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
  } catch (error) {
    console.error(`Error setting storage key "${key}":`, error);
    throw error;
  }
};

/**
 * Get an item from AsyncStorage
 * Automatically JSON parses and returns typed value
 */
export const getItem = async <T>(key: string, defaultValue?: T): Promise<T | null> => {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    return jsonValue ? (JSON.parse(jsonValue) as T) : (defaultValue ?? null);
  } catch (error) {
    console.error(`Error getting storage key "${key}":`, error);
    return defaultValue ?? null;
  }
};

/**
 * Remove an item from AsyncStorage
 */
export const removeItem = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing storage key "${key}":`, error);
    throw error;
  }
};

/**
 * Clear all items from AsyncStorage
 */
export const clearStorage = async (): Promise<void> => {
  try {
    await AsyncStorage.clear();
  } catch (error) {
    console.error('Error clearing storage:', error);
    throw error;
  }
};

/**
 * Get multiple items at once
 */
export const getMultipleItems = async <T extends Record<string, any>>(
  keys: string[]
): Promise<Partial<T>> => {
  try {
    const values = await AsyncStorage.multiGet(keys);
    const result: Partial<T> = {};
    values.forEach(([key, value]) => {
      if (value) {
        try {
          result[key as keyof T] = JSON.parse(value) as T[keyof T];
        } catch {
          result[key as keyof T] = value as T[keyof T];
        }
      }
    });
    return result;
  } catch (error) {
    console.error('Error getting multiple storage items:', error);
    return {};
  }
};

/**
 * Set multiple items at once
 */
export const setMultipleItems = async (items: Record<string, any>): Promise<void> => {
  try {
    const pairs = Object.entries(items).map(([key, value]) => [key, JSON.stringify(value)]);
    await AsyncStorage.multiSet(pairs as [string, string][]);
  } catch (error) {
    console.error('Error setting multiple storage items:', error);
    throw error;
  }
};

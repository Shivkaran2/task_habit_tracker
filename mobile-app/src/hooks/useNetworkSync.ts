import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { loadQueue, removeQueueAction } from '../storage/queue';
import { createTaskRequest, updateTaskRequest, deleteTaskRequest } from '../api/task.api';
import { createHabitRequest, completeHabitRequest, deleteHabitRequest } from '../api/habit.api';
import { isAuthError } from '../api/api';
import { clearAuthState } from '../storage/cache';
import { QueueAction } from '../storage/queue';

const executeAction = async (action: QueueAction) => {
  switch (action.type) {
    case 'CREATE_TASK':
      return createTaskRequest(action.payload);
    case 'UPDATE_TASK':
      return updateTaskRequest(action.payload.id, action.payload.updates);
    case 'DELETE_TASK':
      return deleteTaskRequest(action.payload.id);
    case 'CREATE_HABIT':
      return createHabitRequest(action.payload);
    case 'COMPLETE_HABIT':
      return completeHabitRequest(action.payload.id);
    case 'DELETE_HABIT':
      return deleteHabitRequest(action.payload.id);
    default:
      throw new Error('Unknown action type');
  }
};

export const useNetworkSync = (onLogout: () => Promise<void>) => {
  const [isOnline, setIsOnline] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(Boolean(state.isConnected && state.isInternetReachable));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isOnline) return;

    const syncQueue = async () => {
      setSyncing(true);
      try {
        const queue = await loadQueue();
        const sortedQueue = queue.sort((a, b) => a.timestamp - b.timestamp);
        
        for (const action of sortedQueue) {
          try {
            await executeAction(action);
            await removeQueueAction(action.id);
          } catch (error) {
            if (isAuthError(error)) {
              await clearAuthState();
              await onLogout();
              break;
            }
            // leave item in queue for retry later
            console.warn(`Failed to sync action ${action.id}, will retry later`);
          }
        }
      } catch (error) {
        console.error('Error syncing queue:', error);
      } finally {
        setSyncing(false);
      }
    };

    syncQueue();
  }, [isOnline, onLogout]);

  return { isOnline, syncing };
};

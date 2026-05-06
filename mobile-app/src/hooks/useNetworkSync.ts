import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { loadQueue, removeQueueAction, rewriteQueuedEntityId } from '../storage/queue';
import { createTaskRequest, updateTaskRequest, deleteTaskRequest } from '../api/task.api';
import { createHabitRequest, updateHabitRequest, completeHabitRequest, deleteHabitRequest } from '../api/habit.api';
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
    case 'UPDATE_HABIT':
      return updateHabitRequest(action.payload.id, action.payload.updates);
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
            const result = await executeAction(action);

            // If a CREATE succeeded, rewrite subsequent queued actions that still reference the temporary ID.
            if (action.type === 'CREATE_TASK' && result && typeof result === 'object') {
              const tempId = action.payload?._id ?? action.id;
              const realId = (result as { _id?: string })._id;
              if (typeof tempId === 'string' && typeof realId === 'string' && tempId !== realId) {
                await rewriteQueuedEntityId(tempId, realId);
                // Also update the in-memory sorted queue so the current sync run uses the new id.
                sortedQueue.forEach((a) => {
                  if (a.payload?.id === tempId) a.payload.id = realId;
                  if (a.id === tempId) a.id = realId;
                  if (a.id?.startsWith?.(`${tempId}_`)) a.id = `${realId}_${a.id.slice(tempId.length + 1)}`;
                });
              }
            }

            if (action.type === 'CREATE_HABIT' && result && typeof result === 'object') {
              const tempId = action.payload?._id ?? action.id;
              const realId = (result as { _id?: string })._id;
              if (typeof tempId === 'string' && typeof realId === 'string' && tempId !== realId) {
                await rewriteQueuedEntityId(tempId, realId);
                sortedQueue.forEach((a) => {
                  if (a.payload?.id === tempId) a.payload.id = realId;
                  if (a.id === tempId) a.id = realId;
                  if (a.id?.startsWith?.(`${tempId}_`)) a.id = `${realId}_${a.id.slice(tempId.length + 1)}`;
                });
              }
            }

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

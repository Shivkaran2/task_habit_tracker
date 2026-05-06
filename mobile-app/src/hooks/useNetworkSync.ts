import { useEffect, useRef, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { loadQueue, removeQueueAction, rewriteQueuedEntityId, incrementRetryCount } from '../storage/queue';
import { createTaskRequest, updateTaskRequest, deleteTaskRequest } from '../api/task.api';
import { createHabitRequest, updateHabitRequest, completeHabitRequest, deleteHabitRequest } from '../api/habit.api';
import { isAuthError } from '../api/api';
import { clearAuthState, loadAuthState } from '../storage/cache';
import { QueueAction } from '../storage/queue';
import axios from 'axios';

const MAX_RETRIES = 5;

const getRequestDetails = (action: QueueAction): { method: string; url: string; payload: Record<string, any> } => {
  switch (action.type) {
    case 'CREATE_TASK':
      return { method: 'POST', url: '/tasks', payload: action.payload };
    case 'UPDATE_TASK':
      return { method: 'PUT', url: `/tasks/${action.payload.id}`, payload: action.payload.updates ?? {} };
    case 'DELETE_TASK':
      return { method: 'DELETE', url: `/tasks/${action.payload.id}`, payload: action.payload };
    case 'CREATE_HABIT':
      return { method: 'POST', url: '/habits', payload: action.payload };
    case 'UPDATE_HABIT':
      return { method: 'PUT', url: `/habits/${action.payload.id}`, payload: action.payload.updates ?? {} };
    case 'COMPLETE_HABIT':
      return { method: 'PUT', url: `/habits/${action.payload.id}/complete`, payload: action.payload };
    case 'DELETE_HABIT':
      return { method: 'DELETE', url: `/habits/${action.payload.id}`, payload: action.payload };
    default:
      return { method: 'UNKNOWN', url: 'UNKNOWN', payload: action.payload };
  }
};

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
  const syncingRef = useRef(false);
  const onLogoutRef = useRef(onLogout);
  const lastOnlineRef = useRef<boolean | null>(null);

  useEffect(() => {
    onLogoutRef.current = onLogout;
  }, [onLogout]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable);
      if (lastOnlineRef.current !== online) {
        // eslint-disable-next-line no-console
        console.log(
          `[SYNC] Connectivity changed: connected=${String(state.isConnected)} reachable=${String(
            state.isInternetReachable
          )} -> online=${online}`
        );
        lastOnlineRef.current = online;
      }
      setIsOnline(online);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isOnline) return;

    const syncQueue = async () => {
      if (syncingRef.current) {
        // eslint-disable-next-line no-console
        console.log('[SYNC] Sync already in progress, skipping new run');
        return;
      }
      syncingRef.current = true;
      setSyncing(true);
      try {
        const auth = await loadAuthState();
        // eslint-disable-next-line no-console
        console.log(`[SYNC] Starting sync. Online=${isOnline}. Token present=${Boolean(auth.token)}`);

        if (!auth.token) {
          // Avoid unauthorized spam: queued actions require authenticated endpoints.
          // eslint-disable-next-line no-console
          console.log('[SYNC] Skipping queue sync because auth token is missing.');
          return;
        }

        const queue = await loadQueue();
        const sortedQueue = queue.sort((a, b) => a.timestamp - b.timestamp);
        // eslint-disable-next-line no-console
        console.log(`[SYNC] Loaded queue actions count=${sortedQueue.length}`);

        for (const action of sortedQueue) {
          const details = getRequestDetails(action);
          // eslint-disable-next-line no-console
          console.log(`[SYNC] Processing action ${action.type} (${action.id})`);
          // eslint-disable-next-line no-console
          console.log(`[SYNC] Method: ${details.method}`);
          // eslint-disable-next-line no-console
          console.log(`[SYNC] URL: ${details.url}`);
          // eslint-disable-next-line no-console
          console.log('[SYNC] Payload:', details.payload);

          try {
            const result = await executeAction(action);
            // eslint-disable-next-line no-console
            console.log('[SYNC] Response Status: success');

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
            // eslint-disable-next-line no-console
            console.log(`[SYNC] Action ${action.id} synced and removed from queue`);
          } catch (error) {
            const retryCount = await incrementRetryCount(action.id);
            const canRetry = retryCount < MAX_RETRIES;
            const status = axios.isAxiosError(error) ? error.response?.status : undefined;

            if (axios.isAxiosError(error)) {
              // eslint-disable-next-line no-console
              console.log(`[SYNC] Response Status: ${error.response?.status ?? 'NO_RESPONSE'}`);
              // eslint-disable-next-line no-console
              console.log('[SYNC] Error response body:', error.response?.data ?? null);
            }

            if (isAuthError(error)) {
              // eslint-disable-next-line no-console
              console.error('[SYNC] Error message:', error instanceof Error ? error.message : String(error));
              // eslint-disable-next-line no-console
              console.error('[SYNC] Error stack:', error instanceof Error ? error.stack : 'No stack available');
              // eslint-disable-next-line no-console
              console.warn(`[SYNC] Auth error for action ${action.id}. Clearing auth and logging out.`);
              await clearAuthState();
              await onLogoutRef.current();
              break;
            }

            if (status === 400 || status === 404) {
              // Invalid/obsolete action, remove permanently to avoid endless spam.
              // eslint-disable-next-line no-console
              console.warn(`[SYNC] Action ${action.id} permanently failed with ${status}. Dropping from queue.`);
              await removeQueueAction(action.id);
              continue;
            }

            // eslint-disable-next-line no-console
            console.error('[SYNC] Error message:', error instanceof Error ? error.message : String(error));
            // eslint-disable-next-line no-console
            console.error('[SYNC] Error stack:', error instanceof Error ? error.stack : 'No stack available');

            if (!canRetry) {
              // eslint-disable-next-line no-console
              console.warn(`[SYNC] Action ${action.id} exceeded max retries (${MAX_RETRIES}). Dropping from queue.`);
              await removeQueueAction(action.id);
              continue;
            }

            // leave item in queue for retry later
            // eslint-disable-next-line no-console
            console.warn(`[SYNC] Failed action ${action.id}. Retry count=${retryCount}. Will retry later.`);
          }
        }
      } catch (error) {
        console.error('Error syncing queue:', error);
      } finally {
        syncingRef.current = false;
        setSyncing(false);
      }
    };

    syncQueue();
  }, [isOnline]);

  return { isOnline, syncing };
};

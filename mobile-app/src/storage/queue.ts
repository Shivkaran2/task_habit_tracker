import { getItem, setItem } from '../utils/storage';

export type QueueActionType =
  | 'CREATE_TASK'
  | 'UPDATE_TASK'
  | 'DELETE_TASK'
  | 'CREATE_HABIT'
  | 'UPDATE_HABIT'
  | 'COMPLETE_HABIT'
  | 'DELETE_HABIT';

export interface QueueAction {
  id: string;
  type: QueueActionType;
  payload: Record<string, any>;
  timestamp: number;
  retryCount?: number;
}

const QUEUE_KEY = 'offlineActionQueue';

export const loadQueue = async (): Promise<QueueAction[]> => {
  return (await getItem<QueueAction[]>(QUEUE_KEY)) ?? [];
};

export const saveQueue = async (actions: QueueAction[]): Promise<void> => {
  await setItem(QUEUE_KEY, actions);
};

export const addQueueAction = async (action: QueueAction): Promise<void> => {
  const queue = await loadQueue();
  const deduped = queue.filter((item) => item.id !== action.id);

  // If we have a pending CREATE for the same entity id, merge updates into it.
  if (action.type === 'UPDATE_TASK') {
    const createIdx = deduped.findIndex((q) => q.type === 'CREATE_TASK' && q.id === action.payload.id);
    if (createIdx >= 0) {
      const create = deduped[createIdx];
      deduped[createIdx] = { ...create, payload: { ...create.payload, ...(action.payload.updates ?? {}) } };
      await saveQueue(deduped);
      return;
    }
  }

  if (action.type === 'UPDATE_HABIT') {
    const createIdx = deduped.findIndex((q) => q.type === 'CREATE_HABIT' && q.id === action.payload.id);
    if (createIdx >= 0) {
      const create = deduped[createIdx];
      deduped[createIdx] = { ...create, payload: { ...create.payload, ...(action.payload.updates ?? {}) } };
      await saveQueue(deduped);
      return;
    }
  }

  // If deleting an entity that hasn't been synced yet (pending CREATE), drop the CREATE instead of queueing DELETE.
  if (action.type === 'DELETE_TASK') {
    const withoutCreate = deduped.filter((q) => !(q.type === 'CREATE_TASK' && q.id === action.payload.id));
    if (withoutCreate.length !== deduped.length) {
      await saveQueue(withoutCreate.filter((q) => !q.id.startsWith(`${action.payload.id}_`)));
      return;
    }
  }

  if (action.type === 'DELETE_HABIT') {
    const withoutCreate = deduped.filter((q) => !(q.type === 'CREATE_HABIT' && q.id === action.payload.id));
    if (withoutCreate.length !== deduped.length) {
      await saveQueue(withoutCreate.filter((q) => !q.id.startsWith(`${action.payload.id}_`)));
      return;
    }
  }

  await saveQueue([...deduped, action]);
};

export const removeQueueAction = async (actionId: string): Promise<void> => {
  const queue = await loadQueue();
  await saveQueue(queue.filter((action) => action.id !== actionId));
};

export const incrementRetryCount = async (actionId: string): Promise<number> => {
  const queue = await loadQueue();
  let nextCount = 0;
  const updated = queue.map((action) => {
    if (action.id !== actionId) return action;
    nextCount = (action.retryCount ?? 0) + 1;
    return { ...action, retryCount: nextCount };
  });
  await saveQueue(updated);
  return nextCount;
};

export const clearQueue = async (): Promise<void> => {
  await saveQueue([]);
};

export const rewriteQueuedEntityId = async (temporaryId: string, realId: string): Promise<void> => {
  const queue = await loadQueue();
  const rewritten = queue.map((action) => {
    const next: QueueAction = { ...action, payload: { ...action.payload } };

    if (typeof next.payload.id === 'string' && next.payload.id === temporaryId) {
      next.payload.id = realId;
    }

    if (next.type === 'CREATE_TASK' || next.type === 'CREATE_HABIT') {
      if (typeof next.payload._id === 'string' && next.payload._id === temporaryId) {
        next.payload._id = realId;
      }
    }

    if (next.id === temporaryId) {
      next.id = realId;
    } else if (next.id.startsWith(`${temporaryId}_`)) {
      next.id = `${realId}_${next.id.slice(temporaryId.length + 1)}`;
    }

    return next;
  });

  await saveQueue(rewritten);
};

import { getItem, setItem } from '../utils/storage';

export type QueueActionType = 'CREATE_TASK' | 'UPDATE_TASK' | 'DELETE_TASK' | 'CREATE_HABIT' | 'COMPLETE_HABIT' | 'DELETE_HABIT';

export interface QueueAction {
  id: string;
  type: QueueActionType;
  payload: Record<string, any>;
  timestamp: number;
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
  await saveQueue([...deduped, action]);
};

export const removeQueueAction = async (actionId: string): Promise<void> => {
  const queue = await loadQueue();
  await saveQueue(queue.filter((action) => action.id !== actionId));
};

export const clearQueue = async (): Promise<void> => {
  await saveQueue([]);
};

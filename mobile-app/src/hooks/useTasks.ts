import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchTasks, createTaskRequest, updateTaskRequest, deleteTaskRequest } from '../api/task.api';
import { Task } from '../types/task';
import { addQueueAction } from '../storage/queue';
import { useAuthContext } from './AuthContext';

const generateId = (): string => `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

export const useTasks = () => {
  const queryClient = useQueryClient();
  const { auth, isInitialized } = useAuthContext();

  const query = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: fetchTasks,
    enabled: isInitialized && Boolean(auth.token),
    staleTime: 1000 * 60,
    refetchOnReconnect: true,
    retry: 2
  });

  const createTask = useMutation({
    mutationFn: createTaskRequest,
    onMutate: async (newTask) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const previous = queryClient.getQueryData<Task[]>(['tasks']);
      const optimisticTask = {
        _id: generateId(),
        title: newTask.title ?? 'Untitled Task',
        description: newTask.description,
        dueDate: newTask.dueDate,
        isCompleted: false,
        createdAt: new Date().toISOString()
      } as Task;
      queryClient.setQueryData(['tasks'], (old: Task[] | undefined) => [optimisticTask, ...(old ?? [])]);
      addQueueAction({
        id: optimisticTask._id,
        type: 'CREATE_TASK',
        payload: optimisticTask,
        timestamp: Date.now()
      });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['tasks'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  const updateTask = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Task> }) => updateTaskRequest(id, updates),
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const previous = queryClient.getQueryData<Task[]>(['tasks']);
      queryClient.setQueryData(['tasks'], (old: Task[] | undefined) =>
        (old ?? []).map((task) => (task._id === id ? { ...task, ...updates } : task))
      );
      addQueueAction({ id: `${id}_update`, type: 'UPDATE_TASK', payload: { id, updates }, timestamp: Date.now() });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['tasks'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  const removeTask = useMutation({
    mutationFn: deleteTaskRequest,
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const previous = queryClient.getQueryData<Task[]>(['tasks']);
      queryClient.setQueryData(['tasks'], (old: Task[] | undefined) => (old ?? []).filter((task) => task._id !== id));
      addQueueAction({ id: `${id}_delete`, type: 'DELETE_TASK', payload: { id }, timestamp: Date.now() });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['tasks'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  return { ...query, createTask, updateTask, removeTask };
};

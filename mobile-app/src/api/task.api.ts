import { api } from './api';
import { Task } from '../types/task';

export const fetchTasks = async (): Promise<Task[]> => {
  const response = await api.get('/tasks');
  return response.data.tasks;
};

export const createTaskRequest = async (payload: Partial<Task>): Promise<Task> => {
  const response = await api.post('/tasks', payload);
  return response.data.task;
};

export const updateTaskRequest = async (id: string, payload: Partial<Task>): Promise<Task> => {
  const response = await api.put(`/tasks/${id}`, payload);
  return response.data.task;
};

export const deleteTaskRequest = async (id: string): Promise<void> => {
  await api.delete(`/tasks/${id}`);
};

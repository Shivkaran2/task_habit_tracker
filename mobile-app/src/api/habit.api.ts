import { api } from './api';
import { Habit } from '../types/habit';

export const fetchHabits = async (): Promise<Habit[]> => {
  const response = await api.get('/habits');
  return response.data.habits;
};

export const createHabitRequest = async (payload: Partial<Habit>): Promise<Habit> => {
  const response = await api.post('/habits', payload);
  return response.data.habit;
};

export const updateHabitRequest = async (id: string, payload: Partial<Habit>): Promise<Habit> => {
  const response = await api.put(`/habits/${id}`, payload);
  return response.data.habit;
};

export const completeHabitRequest = async (id: string): Promise<Habit> => {
  const response = await api.put(`/habits/${id}/complete`);
  return response.data.habit;
};

export const deleteHabitRequest = async (id: string): Promise<void> => {
  await api.delete(`/habits/${id}`);
};

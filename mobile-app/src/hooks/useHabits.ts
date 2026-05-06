import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchHabits, createHabitRequest, updateHabitRequest, completeHabitRequest, deleteHabitRequest } from '../api/habit.api';
import { Habit } from '../types/habit';
import { addQueueAction } from '../storage/queue';
import { useAuthContext } from './AuthContext';

const generateId = (): string => `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
const DAY_MS = 24 * 60 * 60 * 1000;

const isSameDay = (dateA: Date, dateB: Date): boolean => dateA.toDateString() === dateB.toDateString();

const isConsecutiveDay = (previousDate: Date, currentDate: Date): boolean => {
  const previousStart = new Date(previousDate.getFullYear(), previousDate.getMonth(), previousDate.getDate()).getTime();
  const currentStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()).getTime();
  return currentStart - previousStart === DAY_MS;
};

export const useHabits = () => {
  const queryClient = useQueryClient();
  const { auth, isInitialized } = useAuthContext();

  const query = useQuery<Habit[]>({
    queryKey: ['habits'],
    queryFn: fetchHabits,
    enabled: isInitialized && Boolean(auth.token),
    staleTime: 1000 * 60,
    refetchOnReconnect: true,
    retry: 2
  });

  const createHabit = useMutation({
    mutationFn: createHabitRequest,
    onMutate: async (newHabit) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      const previous = queryClient.getQueryData<Habit[]>(['habits']);
      const optimisticHabit = {
        _id: generateId(),
        title: newHabit.title ?? 'New habit',
        datesCompleted: [],
        streakCount: 0,
        createdAt: new Date().toISOString()
      } as Habit;
      queryClient.setQueryData(['habits'], (old: Habit[] | undefined) => [optimisticHabit, ...(old ?? [])]);
      addQueueAction({
        id: optimisticHabit._id,
        type: 'CREATE_HABIT',
        payload: optimisticHabit,
        timestamp: Date.now()
      });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['habits'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    }
  });

  const updateHabit = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Habit> }) => updateHabitRequest(id, updates),
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      const previous = queryClient.getQueryData<Habit[]>(['habits']);
      queryClient.setQueryData(['habits'], (old: Habit[] | undefined) =>
        (old ?? []).map((habit) => (habit._id === id ? { ...habit, ...updates } : habit))
      );
      addQueueAction({ id: `${id}_update`, type: 'UPDATE_HABIT', payload: { id, updates }, timestamp: Date.now() });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['habits'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    }
  });

  const completeHabit = useMutation({
    mutationFn: completeHabitRequest,
    onMutate: async (habitId: string) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      const previous = queryClient.getQueryData<Habit[]>(['habits']);
      const now = new Date();
      queryClient.setQueryData(['habits'], (old: Habit[] | undefined) =>
        (old ?? []).map((habit) =>
          {
            if (habit._id !== habitId) {
              return habit;
            }

            const lastCompleted = habit.lastCompletedDate ? new Date(habit.lastCompletedDate) : null;

            // Keep optimistic behavior aligned with backend: no duplicate completion on the same day.
            if (lastCompleted && isSameDay(lastCompleted, now)) {
              return habit;
            }

            const nextStreak = lastCompleted && isConsecutiveDay(lastCompleted, now) ? habit.streakCount + 1 : 1;

            return {
              ...habit,
              streakCount: nextStreak,
              lastCompletedDate: now.toISOString(),
              datesCompleted: [...habit.datesCompleted, now.toISOString()]
            };
          }
        )
      );
      addQueueAction({
        id: `${habitId}_complete`,
        type: 'COMPLETE_HABIT',
        payload: { id: habitId },
        timestamp: Date.now()
      });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['habits'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    }
  });

  const deleteHabit = useMutation({
    mutationFn: deleteHabitRequest,
    onMutate: async (habitId: string) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      const previous = queryClient.getQueryData<Habit[]>(['habits']);
      queryClient.setQueryData(['habits'], (old: Habit[] | undefined) => (old ?? []).filter((habit) => habit._id !== habitId));
      addQueueAction({
        id: `${habitId}_delete`,
        type: 'DELETE_HABIT',
        payload: { id: habitId },
        timestamp: Date.now()
      });
      return { previous };
    },
    onError: (err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['habits'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    }
  });

  return { ...query, createHabit, updateHabit, completeHabit, deleteHabit };
};

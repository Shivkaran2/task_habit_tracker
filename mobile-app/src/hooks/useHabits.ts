import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchHabits, createHabitRequest, completeHabitRequest, deleteHabitRequest } from '../api/habit.api';
import { Habit } from '../types/habit';
import { addQueueAction } from '../storage/queue';

const generateId = (): string => `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

export const useHabits = () => {
  const queryClient = useQueryClient();

  const query = useQuery<Habit[]>({
    queryKey: ['habits'],
    queryFn: fetchHabits,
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

  const completeHabit = useMutation({
    mutationFn: completeHabitRequest,
    onMutate: async (habitId: string) => {
      await queryClient.cancelQueries({ queryKey: ['habits'] });
      const previous = queryClient.getQueryData<Habit[]>(['habits']);
      queryClient.setQueryData(['habits'], (old: Habit[] | undefined) =>
        (old ?? []).map((habit) =>
          habit._id === habitId
            ? {
                ...habit,
                streakCount: habit.streakCount + 1,
                lastCompletedDate: new Date().toISOString(),
                datesCompleted: [...habit.datesCompleted, new Date().toISOString()]
              }
            : habit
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

  return { ...query, createHabit, completeHabit, deleteHabit };
};

import { Request, Response } from 'express';
import { createHabit, deleteHabit, listHabits, completeHabit } from '../services/habit.service';

export const getHabits = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const habits = await listHabits(userId);
  res.json({ habits });
};

export const addHabit = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const { title } = req.body;
  const habit = await createHabit(userId, title);
  res.status(201).json({ habit });
};

export const completeHabitById = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const habitId = req.params.id;
  const habit = await completeHabit(habitId, userId);
  if (!habit) {
    res.status(404).json({ message: 'Habit not found' });
    return;
  }
  res.json({ habit });
};

export const removeHabit = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const habitId = req.params.id;
  await deleteHabit(habitId, userId);
  res.status(204).end();
};

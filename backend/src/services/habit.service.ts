import { Habit, IHabit } from '../models/habit.model';
import { Types } from 'mongoose';

const isSameDay = (dateA: Date, dateB: Date): boolean =>
  dateA.toDateString() === dateB.toDateString();

export const listHabits = async (userId: string): Promise<IHabit[]> => {
  return Habit.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).lean();
};

export const createHabit = async (userId: string, title: string): Promise<IHabit> => {
  return Habit.create({ userId: new Types.ObjectId(userId), title });
};

export const updateHabit = async (habitId: string, userId: string, title: string): Promise<IHabit | null> => {
  return Habit.findOneAndUpdate(
    { _id: habitId, userId: new Types.ObjectId(userId) },
    { title },
    { new: true }
  );
};

export const completeHabit = async (habitId: string, userId: string): Promise<IHabit | null> => {
  const habit = await Habit.findOne({ _id: habitId, userId: new Types.ObjectId(userId) });
  if (!habit) return null;

  const today = new Date();
  if (habit.lastCompletedDate && isSameDay(habit.lastCompletedDate, today)) {
    return habit;
  }

  const shouldContinueStreak = habit.lastCompletedDate && new Date(habit.lastCompletedDate).getTime() + 24 * 60 * 60 * 1000 >= today.getTime();
  habit.datesCompleted.push(today);
  habit.streakCount = shouldContinueStreak ? habit.streakCount + 1 : 1;
  habit.lastCompletedDate = today;
  await habit.save();
  return habit;
};

export const deleteHabit = async (habitId: string, userId: string): Promise<void> => {
  await Habit.deleteOne({ _id: habitId, userId: new Types.ObjectId(userId) });
};

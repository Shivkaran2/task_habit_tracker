import { Task, ITask } from '../models/task.model';
import { Types } from 'mongoose';

export const listTasks = async (userId: string): Promise<ITask[]> => {
  return Task.find({ userId: new Types.ObjectId(userId) }).sort({ createdAt: -1 }).lean();
};

export const createTask = async (userId: string, title: string, description?: string, dueDate?: Date): Promise<ITask> => {
  return Task.create({ userId: new Types.ObjectId(userId), title, description, dueDate });
};

export const updateTask = async (taskId: string, userId: string, data: Partial<Pick<ITask, 'title' | 'description' | 'dueDate' | 'isCompleted'>>): Promise<ITask | null> => {
  return Task.findOneAndUpdate({ _id: taskId, userId: new Types.ObjectId(userId) }, data, { new: true });
};

export const deleteTask = async (taskId: string, userId: string): Promise<void> => {
  await Task.deleteOne({ _id: taskId, userId: new Types.ObjectId(userId) });
};

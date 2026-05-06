import { Request, Response } from 'express';
import { createTask, deleteTask, listTasks, updateTask } from '../services/task.service';

const parseDueDate = (value: unknown): Date | undefined => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid dueDate');
  }
  return parsed;
};

export const getTasks = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const tasks = await listTasks(userId);
  res.json({ tasks });
};

export const addTask = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const { title, description, dueDate } = req.body;
  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ message: 'Title is required' });
    return;
  }
  let parsedDueDate: Date | undefined;
  try {
    parsedDueDate = parseDueDate(dueDate);
  } catch {
    res.status(400).json({ message: 'Invalid dueDate' });
    return;
  }
  const task = await createTask(userId, title.trim(), description, parsedDueDate);
  res.status(201).json({ task });
};

export const editTask = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const taskId = req.params.id;
  const { title, description, dueDate, isCompleted } = req.body as {
    title?: unknown;
    description?: unknown;
    dueDate?: unknown;
    isCompleted?: unknown;
  };

  const updates: { title?: string; description?: string; dueDate?: Date; isCompleted?: boolean } = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ message: 'Title must be a non-empty string' });
      return;
    }
    updates.title = title.trim();
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      res.status(400).json({ message: 'Description must be a string' });
      return;
    }
    updates.description = description;
  }

  if (dueDate !== undefined) {
    try {
      updates.dueDate = parseDueDate(dueDate);
    } catch {
      res.status(400).json({ message: 'Invalid dueDate' });
      return;
    }
  }

  if (isCompleted !== undefined) {
    if (typeof isCompleted !== 'boolean') {
      res.status(400).json({ message: 'isCompleted must be a boolean' });
      return;
    }
    updates.isCompleted = isCompleted;
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ message: 'No valid fields provided for update' });
    return;
  }

  const updated = await updateTask(taskId, userId, updates);
  if (!updated) {
    res.status(404).json({ message: 'Task not found' });
    return;
  }
  res.json({ task: updated });
};

export const removeTask = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const taskId = req.params.id;
  await deleteTask(taskId, userId);
  res.status(204).end();
};

import { Request, Response } from 'express';
import { createTask, deleteTask, listTasks, updateTask } from '../services/task.service';

export const getTasks = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const tasks = await listTasks(userId);
  res.json({ tasks });
};

export const addTask = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const { title, description, dueDate } = req.body;
  const task = await createTask(userId, title, description, dueDate ? new Date(dueDate) : undefined);
  res.status(201).json({ task });
};

export const editTask = async (req: Request, res: Response): Promise<void> => {
  const userId = req.userId;
  const taskId = req.params.id;
  const updated = await updateTask(taskId, userId, req.body);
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

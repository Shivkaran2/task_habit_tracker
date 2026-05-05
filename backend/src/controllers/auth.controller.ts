import { Request, Response } from 'express';
import { loginUser, registerUser, verifyEmailToken } from '../services/auth.service';

export const signup = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body;
  const user = await registerUser(name, email, password);
  res.status(201).json({ message: 'Verification email sent', user: { id: user.id, email: user.email, name: user.name } });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  const token = await loginUser(email, password);
  res.json({ token });
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  const { token } = req.query;
  if (!token || Array.isArray(token)) {
    res.status(400).json({ message: 'Verification token is required' });
    return;
  }
  await verifyEmailToken(token);
  res.json({ message: 'Email verified successfully' });
};

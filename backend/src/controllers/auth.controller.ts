import { Request, Response } from 'express';
import { loginUser, registerUser, verifyEmailToken } from '../services/auth.service';

export const signup = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body;
  // eslint-disable-next-line no-console
  console.log(`[AUTH] [SIGNUP] Request received for email=${email ?? 'N/A'}`);
  try {
    const user = await registerUser(name, email, password);
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [SIGNUP] Response success for email=${email}`);
    res.status(201).json({ message: 'Verification email sent', user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`[AUTH] [SIGNUP ERROR] Controller failed for email=${email ?? 'N/A'}`, error);
    throw error;
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  // eslint-disable-next-line no-console
  console.log(`[AUTH] [LOGIN] Request received for email=${email ?? 'N/A'}`);
  try {
    const token = await loginUser(email, password);
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [LOGIN] Response success for email=${email}`);
    res.json({ token });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`[AUTH] [LOGIN ERROR] Controller failed for email=${email ?? 'N/A'}`, error);
    throw error;
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  const { token } = req.query;
  // eslint-disable-next-line no-console
  console.log('[AUTH] [VERIFY] Verification request received');
  try {
    if (!token || Array.isArray(token) || typeof token !== 'string') {
      // eslint-disable-next-line no-console
      console.warn('[AUTH] [VERIFY] Validation failed: token missing or invalid type');
      res.status(400).json({ message: 'Verification token is required' });
      return;
    }
    await verifyEmailToken(token);
    // eslint-disable-next-line no-console
    console.log('[AUTH] [VERIFY] Email verification successful');
    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[AUTH] [VERIFY ERROR] Controller failed during verification', error);
    throw error;
  }
};

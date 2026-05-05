import { Request, Response, NextFunction } from 'express';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
};

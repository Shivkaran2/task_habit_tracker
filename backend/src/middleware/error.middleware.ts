import { Request, Response, NextFunction } from 'express';

const SENSITIVE_KEYS = new Set(['password', 'confirmPassword', 'newPassword', 'oldPassword', 'token']);

const sanitizeBody = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeBody(item));
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>((acc, [key, val]) => {
      if (SENSITIVE_KEYS.has(key)) {
        acc[key] = '***';
        return acc;
      }

      acc[key] = sanitizeBody(val);
      return acc;
    }, {});
  }

  return value;
};

const getStatusCode = (message: string): number => {
  const normalized = message.toLowerCase();

  if (normalized.includes('required') || normalized.includes('invalid') || normalized.includes('already exists')) {
    return 400;
  }
  if (normalized.includes('not verified')) {
    return 403;
  }
  if (normalized.includes('not found')) {
    return 404;
  }

  return 500;
};

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  const timestamp = new Date().toISOString();
  const safeBody = sanitizeBody(req.body);
  const message = err.message || 'Internal Server Error';
  const statusCode = getStatusCode(message);

  // eslint-disable-next-line no-console
  console.error(`[ERROR] [${timestamp}] ${req.method} ${req.originalUrl}`);
  // eslint-disable-next-line no-console
  console.error('[ERROR] Request body:', safeBody);
  // eslint-disable-next-line no-console
  console.error('[ERROR] Message:', message);
  // eslint-disable-next-line no-console
  console.error('[ERROR] Stack:', err.stack ?? 'No stack trace available');

  res.status(statusCode).json({ message });
};

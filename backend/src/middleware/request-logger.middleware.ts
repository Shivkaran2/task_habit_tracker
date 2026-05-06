import { NextFunction, Request, Response } from 'express';

const SENSITIVE_KEYS = new Set(['password', 'confirmPassword', 'newPassword', 'oldPassword', 'token']);

const maskSensitiveData = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveData(item));
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>((acc, [key, val]) => {
      if (SENSITIVE_KEYS.has(key)) {
        acc[key] = '***';
        return acc;
      }
      acc[key] = maskSensitiveData(val);
      return acc;
    }, {});
  }

  return value;
};

export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const startedAt = Date.now();
  const timestamp = new Date().toISOString();

  // eslint-disable-next-line no-console
  console.log(`[AUTH] [REQUEST] [${timestamp}] ${req.method} ${req.originalUrl}`);

  if (req.body && Object.keys(req.body).length > 0) {
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [REQUEST] Body:`, maskSensitiveData(req.body));
  }

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    // eslint-disable-next-line no-console
    console.log(`[AUTH] [RESPONSE] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
  });

  next();
};


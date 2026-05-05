import { config } from 'dotenv';
config();

const getEnv = (key: string, fallback?: string): string => {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing environment variable ${key}`);
  }
  return value;
};

export const env = {
  PORT: Number(getEnv('PORT', '4000')),
  MONGO_URI: getEnv('MONGO_URI', 'mongodb://127.0.0.1:27017/smarttracker'),
  JWT_SECRET: getEnv('JWT_SECRET', 'replace_with_strong_secret'),
  JWT_EXPIRES_IN: getEnv('JWT_EXPIRES_IN', '1d'),
  EMAIL_FROM: getEnv('EMAIL_FROM', 'no-reply@smarttracker.local'),
  SMTP_HOST: getEnv('SMTP_HOST', ''),
  SMTP_PORT: Number(getEnv('SMTP_PORT', '587')),
  SMTP_SECURE: getEnv('SMTP_SECURE', 'false') === 'true',
  SMTP_USER: getEnv('SMTP_USER', ''),
  SMTP_PASS: getEnv('SMTP_PASS', ''),
  CLIENT_URL: getEnv('CLIENT_URL', 'http://localhost:19006')
};

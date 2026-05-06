import dotenv from 'dotenv';
import path from 'path';

dotenv.config({
  path: path.resolve(process.cwd(), '.env'),
  override: true,
});

import { connectDatabase } from './config/db';
import app from './app';
import { env } from './config/env';

const start = async (): Promise<void> => {
  await connectDatabase();

  // eslint-disable-next-line no-console
  console.log('SMTP_HOST =', process.env.SMTP_HOST);

  app.listen(env.PORT, () => {
    console.log(`Backend listening on http://localhost:${env.PORT}`);
  });
};

start().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Application failed to start:', error);
  process.exit(1);
});

import dotenv from 'dotenv';
dotenv.config();

import { connectDatabase } from './config/db';
import app from './app';
import { env } from './config/env';

const start = async (): Promise<void> => {
  await connectDatabase();

  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend listening on http://localhost:${env.PORT}`);
  });
};

start().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Application failed to start:', error);
  process.exit(1);
});

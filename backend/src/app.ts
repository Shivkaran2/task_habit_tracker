import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import 'express-async-errors';
import authRoutes from './routes/auth.routes';
import taskRoutes from './routes/task.routes';
import habitRoutes from './routes/habit.routes';
import { errorHandler } from './middleware/error.middleware';
import { requestLogger } from './middleware/request-logger.middleware';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);
app.use('/habits', habitRoutes);

app.use(errorHandler);

export default app;

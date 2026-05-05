import { Schema, model, Document, Types } from 'mongoose';

export interface IHabit extends Document {
  userId: Types.ObjectId;
  title: string;
  datesCompleted: Date[];
  streakCount: number;
  lastCompletedDate?: Date;
  createdAt: Date;
}

const habitSchema = new Schema<IHabit>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    datesCompleted: { type: [Date], default: [] },
    streakCount: { type: Number, default: 0 },
    lastCompletedDate: { type: Date }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Habit = model<IHabit>('Habit', habitSchema);

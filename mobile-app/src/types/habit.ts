export interface Habit {
  _id: string;
  title: string;
  datesCompleted: string[];
  streakCount: number;
  lastCompletedDate?: string;
  createdAt: string;
}

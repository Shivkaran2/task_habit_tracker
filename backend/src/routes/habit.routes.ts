import { Router } from 'express';
import { addHabit, completeHabitById, editHabit, getHabits, removeHabit } from '../controllers/habit.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);
router.get('/', getHabits);
router.post('/', addHabit);
router.put('/:id', editHabit);
router.put('/:id/complete', completeHabitById);
router.delete('/:id', removeHabit);

export default router;

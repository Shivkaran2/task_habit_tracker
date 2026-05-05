import { Router } from 'express';
import { login, signup, verifyEmail } from '../controllers/auth.controller';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/verify-email', verifyEmail);

export default router;

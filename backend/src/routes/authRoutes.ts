import { Router } from 'express';
import { registerStaffHandler, loginStaffHandler } from '../controllers/authController.js';

const router = Router();

// Public authentication endpoints
router.post('/register', registerStaffHandler);
router.post('/login', loginStaffHandler);

export default router;
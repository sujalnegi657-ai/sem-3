import { Router } from 'express';
import { getMe, updateProfile } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.get('/me', requireAuth, asyncHandler(getMe));
router.put('/profile', requireAuth, asyncHandler(updateProfile));

export default router;

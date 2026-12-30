import { Router } from 'express';
import {
  addContribution,
  createGoal,
  deleteGoal,
  listContributions,
  listGoals,
  updateGoal,
} from '../controllers/goalController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listGoals));
router.post('/', asyncHandler(createGoal));
router.put('/:id', asyncHandler(updateGoal));
router.delete('/:id', asyncHandler(deleteGoal));

router.get('/:id/contributions', asyncHandler(listContributions));
router.post('/:id/contributions', asyncHandler(addContribution));

export default router;

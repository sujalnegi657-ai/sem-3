import { Router } from 'express';
import {
  createBudget,
  listBudgets,
  updateBudget,
} from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listBudgets));
router.post('/', asyncHandler(createBudget));
router.put('/:id', asyncHandler(updateBudget));

export default router;

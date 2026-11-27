import express from 'express';
import { getExerciseById, submitExercise } from '../controllers/exerciseController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/:id', getExerciseById);
router.post('/:id/submit', authenticateToken, submitExercise);

export default router;

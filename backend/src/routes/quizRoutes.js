import express from 'express';
import { getQuizByCourseId, submitQuizAttempt } from '../controllers/quizController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/course/:courseId', authenticateToken, getQuizByCourseId);
router.post('/:id/submit', authenticateToken, submitQuizAttempt);

export default router;

import express from 'express';
import { getLessonById, completeLesson, reportLessonContent } from '../controllers/lessonController.js';
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/:id', optionalAuth, getLessonById);
router.post('/:id/complete', authenticateToken, completeLesson);
router.post('/:id/report', optionalAuth, reportLessonContent);

export default router;

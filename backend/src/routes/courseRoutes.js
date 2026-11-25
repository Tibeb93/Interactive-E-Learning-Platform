import express from 'express';
import { getCourses, getCourseById, enrollCourse } from '../controllers/courseController.js';
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getCourses);
router.get('/:id', optionalAuth, getCourseById);
router.post('/:id/enroll', authenticateToken, enrollCourse);

export default router;

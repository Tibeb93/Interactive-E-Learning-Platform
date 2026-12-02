import express from 'express';
import {
  getCourses,
  getCourseById,
  enrollCourse,
  getCourseReviews,
  upsertCourseReview
} from '../controllers/courseController.js';
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getCourses);
router.get('/:id', optionalAuth, getCourseById);
router.post('/:id/enroll', authenticateToken, enrollCourse);
router.get('/:id/reviews', getCourseReviews);
router.post('/:id/reviews', authenticateToken, upsertCourseReview);

export default router;

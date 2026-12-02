import express from 'express';
import {
  getAdminStats,
  getAdminUsers,
  updateUserRole,
  getAdminCertificates,
  getAdminCourses,
  updateCourseStatus
} from '../controllers/adminController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Enforce both JWT authentication and Administrator role on all admin routes
router.use(authenticateToken);
router.use(requireRole('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getAdminUsers);
router.patch('/users/:id/role', updateUserRole);
router.get('/certificates', getAdminCertificates);
router.get('/courses', getAdminCourses);
router.patch('/courses/:id/status', updateCourseStatus);

export default router;

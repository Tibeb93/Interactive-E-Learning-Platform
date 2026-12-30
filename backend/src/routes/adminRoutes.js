import express from 'express';
import {
  getAdminStats,
  getAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  updateUserRole,
  updateUserStatus,
  getInstructorRequests,
  reviewInstructorRequest,
  getContentReports,
  updateContentReportStatus,
  getContactMessages,
  replyToContactMessage,
  deleteContactMessage,
  getAdminCertificates,
  getAdminCourses,
  updateAdminCourse,
  updateCourseStatus,
  uploadCourseThumbnail,
  getAdminSettings,
  updateAdminSettings,
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory
} from '../controllers/adminController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Enforce both JWT authentication and Administrator role on all admin routes
router.use(authenticateToken);
router.use(requireRole('admin'));

router.get('/stats', getAdminStats);

// User Management CRUD
router.get('/users', getAdminUsers);
router.post('/users', createAdminUser);
router.put('/users/:id', updateAdminUser);
router.delete('/users/:id', deleteAdminUser);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);

// Instructor Role Requests
router.get('/instructor-requests', getInstructorRequests);
router.patch('/instructor-requests/:id', reviewInstructorRequest);

// Content Moderation Reports
router.get('/reports', getContentReports);
router.patch('/reports/:id', updateContentReportStatus);

// Contact Inquiries & Email Replies
router.get('/contact-messages', getContactMessages);
router.post('/contact-messages/:id/reply', replyToContactMessage);
router.delete('/contact-messages/:id', deleteContactMessage);

// Course Governance & Thumbnail Uploads
router.get('/courses', getAdminCourses);
router.put('/courses/:id', updateAdminCourse);
router.patch('/courses/:id/status', updateCourseStatus);
router.post('/upload-thumbnail', uploadCourseThumbnail);

// Certificates
router.get('/certificates', getAdminCertificates);

// Site & Feature Settings
router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);

// Dynamic Categories
router.get('/categories', getAdminCategories);
router.post('/categories', createAdminCategory);
router.put('/categories/:id', updateAdminCategory);
router.delete('/categories/:id', deleteAdminCategory);

export default router;

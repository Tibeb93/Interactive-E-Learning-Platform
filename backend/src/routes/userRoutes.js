import express from 'express';
import { getStudentDashboard } from '../controllers/userController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/dashboard', authenticateToken, getStudentDashboard);

export default router;

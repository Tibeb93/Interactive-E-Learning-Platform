import express from 'express';
import authRoutes from './authRoutes.js';
import courseRoutes from './courseRoutes.js';

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);

export default router;

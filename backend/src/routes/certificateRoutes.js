import express from 'express';
import { claimCertificate, downloadCertificatePDF, verifyCertificate } from '../controllers/certificateController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/courses/:id', authenticateToken, claimCertificate);
router.get('/:code/pdf', downloadCertificatePDF);
router.get('/verify/:code', verifyCertificate);

export default router;

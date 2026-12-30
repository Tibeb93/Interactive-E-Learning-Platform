import express from 'express';
import { getPublicBootstrap, submitContactMessage } from '../controllers/settingsController.js';

const router = express.Router();

router.get('/public', getPublicBootstrap);
router.post('/contact', submitContactMessage);

export default router;

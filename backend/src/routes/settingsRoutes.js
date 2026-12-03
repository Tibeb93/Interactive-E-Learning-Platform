import express from 'express';
import { getPublicBootstrap } from '../controllers/settingsController.js';

const router = express.Router();

router.get('/public', getPublicBootstrap);

export default router;

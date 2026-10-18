import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Authenticated dashboard routes
router.use(authenticate);

router.get('/stats', getDashboardStats);

export default router;

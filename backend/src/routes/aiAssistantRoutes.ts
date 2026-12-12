import { Router } from 'express';
import { chatWithAssistant } from '../controllers/aiAssistantController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { aiChatLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

/**
 * POST /api/ai/assistant
 * استعلامات حوارية لمساعد بَيَان الذكي (مرتكزة على سياق المركز)
 */
router.post('/assistant', authenticate, aiChatLimiter, chatWithAssistant);

export default router;

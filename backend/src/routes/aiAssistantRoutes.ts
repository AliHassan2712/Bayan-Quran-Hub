import { Router } from 'express';
import { chatWithAssistant } from '../controllers/aiAssistantController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { aiChatLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

/**
 * POST /api/ai/assistant
 * Conversational queries to Bayan AI Assistant (Grounded in center context)
 */
router.post('/assistant', authenticate, aiChatLimiter, chatWithAssistant);

export default router;

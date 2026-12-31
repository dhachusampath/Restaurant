import {Router} from 'express';
import { verifyJWT } from '../middleware/authMiddleware';
import {aiChatHandler} from '../controllers/aiController.js';

const router = Router();

//Protected endpoints: POST /api/ai/chat
router.post('/chat',verifyJWT,aiChatHandler);

export default router;
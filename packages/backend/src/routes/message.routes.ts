import { Router } from 'express';
import { body } from 'express-validator';
import {
  getConversations,
  getConversation,
  sendMessage,
  markAsRead,
  startDirectConversation,
  getOrCreateActivityConversation,
  acceptMessageRequest,
  ignoreMessageRequest,
  declineMessageRequest,
  withdrawMessageRequest,
  resendMessageRequest,
} from '../controllers/message.controller';
import { protect, requireVerifiedEmail } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';

const router = Router();

router.use(protect);

router.get('/conversations', getConversations);
router.get('/conversations/:id', getConversation);
router.post(
  '/conversations/:id/messages',
  requireVerifiedEmail,
  validateRequest([
    body('content').trim().notEmpty().withMessage('Message content is required'),
    body('type').optional().isIn(['text', 'image', 'system']).withMessage('Invalid message type'),
  ]),
  sendMessage
);
router.put('/conversations/:id/read', markAsRead);
router.post('/conversations/direct/:userId', requireVerifiedEmail, startDirectConversation);
router.get('/conversations/activity/:activityId', getOrCreateActivityConversation);
router.post('/conversations/:id/request/accept', acceptMessageRequest);
router.post('/conversations/:id/request/ignore', ignoreMessageRequest);
router.post('/conversations/:id/request/decline', declineMessageRequest);
router.post('/conversations/:id/request/withdraw', withdrawMessageRequest);
router.post('/conversations/:id/request/resend', resendMessageRequest);

export default router;

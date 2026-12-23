import { Router } from 'express';
import { body } from 'express-validator';
import { submitContactMessage } from '../controllers/contact.controller';
import { validateRequest } from '../middleware/validate';
import { contactLimiter } from '../middleware/rateLimits';

const router = Router();

// Public: anyone can reach the Contact page without signing in.
router.post(
  '/',
  contactLimiter,
  validateRequest([
    body('name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address'),
    body('description')
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Description must be between 10 and 2000 characters'),
  ]),
  submitContactMessage
);

export default router;

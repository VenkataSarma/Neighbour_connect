import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  googleAuth,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  updatePreferences,
  changePassword,
  getMe,
  deleteAccount,
} from '../controllers/auth.controller';
import { protect } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { authLimiter, refreshLimiter, verificationEmailLimiter } from '../middleware/rateLimits';

const router = Router();

// Public routes
router.post(
  '/register',
  authLimiter,
  validateRequest([
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('fullName').notEmpty().withMessage('Full name is required'),
    body('username')
      .isLength({ min: 3, max: 30 })
      .matches(/^[a-z0-9_]+$/)
      .withMessage('Username must be 3-30 characters, lowercase alphanumeric and underscores only'),
    body('city').optional().isString(),
    body('locality').optional().isString(),
  ]),
  register
);

router.post(
  '/login',
  authLimiter,
  validateRequest([
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').notEmpty().withMessage('Password is required'),
  ]),
  login
);

router.post(
  '/google',
  authLimiter,
  validateRequest([
    body('idToken').isString().notEmpty().withMessage('Google credential is required'),
  ]),
  googleAuth
);

router.post(
  '/logout',
  refreshLimiter,
  validateRequest([body('refreshToken').notEmpty().withMessage('Refresh token is required')]),
  logout
);

router.post(
  '/refresh-token',
  refreshLimiter,
  validateRequest([body('refreshToken').notEmpty().withMessage('Refresh token is required')]),
  refreshToken
);

router.post(
  '/forgot-password',
  authLimiter,
  validateRequest([body('email').isEmail().withMessage('Please provide a valid email')]),
  forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  validateRequest([
    body('token').notEmpty().withMessage('Reset token is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ]),
  resetPassword
);

router.post(
  '/verify-email',
  authLimiter,
  validateRequest([body('token').notEmpty().withMessage('Verification token is required')]),
  verifyEmail
);

// Protected routes
router.use(protect);

router.get('/me', getMe);

router.post('/resend-verification', verificationEmailLimiter, resendVerificationEmail);

router.put(
  '/preferences',
  validateRequest([
    body('pushNotifications').optional().isBoolean(),
    body('emailDigests').optional().isBoolean(),
    body('theme').optional().isIn(['light', 'dark', 'system']),
  ]),
  updatePreferences
);

router.put(
  '/change-password',
  authLimiter,
  validateRequest([
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ]),
  changePassword
);

router.delete('/account', authLimiter, deleteAccount);

export default router;

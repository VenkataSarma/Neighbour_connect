import { Router } from 'express';
import { body } from 'express-validator';
import {
  getDashboardStats,
  listUsers,
  updateUserStatus,
  updateUserRole,
  listActivities,
  moderateActivity,
  listAllCategories,
  listAuditLogs,
} from '../controllers/admin.controller';
import {
  listContactMessages,
  updateContactMessageStatus,
} from '../controllers/contact.controller';
import { protect, restrictTo } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';

const router = Router();

// Every admin endpoint requires a valid session AND the database admin role.
router.use(protect, restrictTo('admin'));

router.get('/stats', getDashboardStats);

router.get('/users', listUsers);
router.patch(
  '/users/:id/status',
  validateRequest([
    body('isSuspended').isBoolean().withMessage('isSuspended must be a boolean'),
    body('reason').optional().isString(),
  ]),
  updateUserStatus
);
router.patch(
  '/users/:id/role',
  validateRequest([
    body('role').isIn(['user', 'admin']).withMessage('Invalid role'),
  ]),
  updateUserRole
);

router.get('/activities', listActivities);
router.patch(
  '/activities/:id/status',
  validateRequest([
    body('status')
      .isIn(['open', 'cancelled', 'completed'])
      .withMessage('Invalid status'),
    body('reason').optional().isString(),
  ]),
  moderateActivity
);

router.get('/categories', listAllCategories);

router.get('/contact-messages', listContactMessages);
router.patch(
  '/contact-messages/:id/status',
  validateRequest([
    body('status')
      .isIn(['reviewed', 'resolved', 'dismissed'])
      .withMessage('Invalid status'),
    body('resolution').optional().isString(),
  ]),
  updateContactMessageStatus
);

router.get('/audit-logs', listAuditLogs);

export default router;

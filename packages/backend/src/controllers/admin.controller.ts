import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import User from '../models/User';
import Activity from '../models/Activity';
import ActivityParticipant from '../models/ActivityParticipant';
import Report from '../models/Report';
import ContactMessage from '../models/ContactMessage';
import Category from '../models/Category';
import Session from '../models/Session';
import Notification from '../models/Notification';
import AuditLog from '../models/AuditLog';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getPagination, getPaginationMeta } from '../utils/pagination';
import { recordAudit } from '../utils/audit';

/** Escape user input before using it inside a MongoDB $regex. */
const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const paginated = <T>(
  res: Response,
  message: string,
  items: T[],
  total: number,
  page: number,
  limit: number
): Response => sendSuccess(res, 200, message, items, getPaginationMeta(total, page, limit));

export const getDashboardStats = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      newUsersLast7Days,
      totalActivities,
      activeActivities,
      cancelledActivities,
      pendingReports,
      resolvedReports,
      pendingContactMessages,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ isActive: true, isSuspended: false }),
      User.countDocuments({ isSuspended: true }),
      User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      Activity.countDocuments({}),
      Activity.countDocuments({ status: { $in: ['open', 'full'] }, date: { $gte: now } }),
      Activity.countDocuments({ status: 'cancelled' }),
      Report.countDocuments({ status: 'pending' }),
      Report.countDocuments({ status: 'resolved' }),
      ContactMessage.countDocuments({ status: 'pending' }),
      User.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .select('fullName username email role isActive isSuspended createdAt'),
    ]);

    return sendSuccess(res, 200, 'Dashboard stats retrieved successfully', {
      totals: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        newUsersLast7Days,
        totalActivities,
        activeActivities,
        cancelledActivities,
        pendingReports,
        resolvedReports,
        pendingContactMessages,
      },
      recentUsers,
    });
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';

    const filter: Record<string, unknown> = {};

    if (search) {
      const term = escapeRegex(search);
      filter.$or = [
        { fullName: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
        { username: { $regex: term, $options: 'i' } },
      ];
    }

    if (role === 'user' || role === 'admin') {
      filter.role = role;
    }

    if (status === 'active') {
      filter.isActive = true;
      filter.isSuspended = false;
    } else if (status === 'suspended') {
      filter.isSuspended = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          'fullName username email role isActive isSuspended suspendedReason isEmailVerified createdAt lastSeen'
        ),
      User.countDocuments(filter),
    ]);

    return paginated(res, 'Users retrieved successfully', users, total, page, limit);
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { id } = req.params;
    const { isSuspended, reason } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid user id');
    }

    if (id === req.user?.userId) {
      return sendError(res, 400, 'You cannot change your own account status.');
    }

    if (typeof isSuspended !== 'boolean') {
      return sendError(res, 400, 'isSuspended must be a boolean');
    }

    const user = await User.findById(id);

    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    // Never allow the platform to lose its last usable admin.
    if (isSuspended && user.role === 'admin') {
      const otherActiveAdmins = await User.countDocuments({
        _id: { $ne: user._id },
        role: 'admin',
        isActive: true,
        isSuspended: false,
      });

      if (otherActiveAdmins === 0) {
        return sendError(res, 400, 'You cannot suspend the last active admin.');
      }
    }

    user.isSuspended = isSuspended;
    user.suspendedReason = isSuspended ? reason || 'Policy violation' : undefined;
    await user.save();

    // A suspended user must lose their existing sessions immediately.
    if (isSuspended) {
      await Session.deleteMany({ user: user._id });
    }

    await recordAudit(req, {
      action: isSuspended ? 'user.suspend' : 'user.reinstate',
      targetType: 'user',
      targetId: user._id.toString(),
      targetLabel: user.email,
      metadata: {
        role: user.role,
        reason: isSuspended ? user.suspendedReason : undefined,
      },
    });

    return sendSuccess(
      res,
      200,
      isSuspended ? 'User suspended successfully' : 'User reinstated successfully',
      user
    );
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid user id');
    }

    if (!['user', 'admin'].includes(role)) {
      return sendError(res, 400, 'Role must be either user or admin');
    }

    if (id === req.user?.userId) {
      return sendError(res, 400, 'You cannot change your own role.');
    }

    const user = await User.findById(id);

    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    // Demoting the last active admin would lock everyone out of the panel.
    if (user.role === 'admin' && role === 'user') {
      const otherActiveAdmins = await User.countDocuments({
        _id: { $ne: user._id },
        role: 'admin',
        isActive: true,
        isSuspended: false,
      });

      if (otherActiveAdmins === 0) {
        return sendError(res, 400, 'You cannot demote the last active admin.');
      }
    }

    const previousRole = user.role;
    user.role = role;
    await user.save();

    // Force a fresh login so the new role takes effect on every device.
    await Session.deleteMany({ user: user._id });

    await recordAudit(req, {
      action: 'user.role_change',
      targetType: 'user',
      targetId: user._id.toString(),
      targetLabel: user.email,
      metadata: { from: previousRole, to: role },
    });

    return sendSuccess(res, 200, `User role changed to ${role}`, user);
  } catch (error) {
    next(error);
  }
};

export const listActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';

    const filter: Record<string, unknown> = {};

    if (search) {
      const term = escapeRegex(search);
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { city: { $regex: term, $options: 'i' } },
        { locality: { $regex: term, $options: 'i' } },
      ];
    }

    if (status) {
      filter.status = status;
    }

    if (category && mongoose.isValidObjectId(category)) {
      filter.category = category;
    }

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('organizer', 'fullName username email')
        .populate('category', 'name slug'),
      Activity.countDocuments(filter),
    ]);

    return paginated(res, 'Activities retrieved successfully', activities, total, page, limit);
  } catch (error) {
    next(error);
  }
};

export const moderateActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid activity id');
    }

    if (!['open', 'cancelled', 'completed'].includes(status)) {
      return sendError(res, 400, 'Status must be open, cancelled, or completed');
    }

    const activity = await Activity.findById(id);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    const organizerId = activity.organizer.toString();
    const previousStatus = activity.status;

    activity.status = status;
    activity.cancelReason =
      status === 'cancelled'
        ? reason || 'Removed by an administrator'
        : undefined;
    await activity.save();

    // Let everyone involved know the event is off.
    if (status === 'cancelled') {
      const participants = await ActivityParticipant.find({
        activity: activity._id,
        status: { $in: ['pending', 'accepted'] },
      }).select('user');

      const recipientIds = new Set(
        participants.map((participant) => participant.user.toString())
      );
      recipientIds.delete(organizerId);

      if (recipientIds.size > 0) {
        await Notification.insertMany(
          Array.from(recipientIds).map((userId) => ({
            recipient: userId,
            type: 'activity_cancelled',
            title: 'Activity cancelled by an administrator',
            body: `"${activity.title}" has been cancelled by an administrator.`,
            data: { activityId: activity._id.toString() },
          }))
        );
      }
    }

    const populated = await Activity.findById(activity._id)
      .populate('organizer', 'fullName username email')
      .populate('category', 'name slug');

    await recordAudit(req, {
      action:
        status === 'cancelled'
          ? 'activity.cancel'
          : status === 'completed'
            ? 'activity.complete'
            : 'activity.restore',
      targetType: 'activity',
      targetId: activity._id.toString(),
      targetLabel: activity.title,
      metadata: {
        from: previousStatus,
        to: status,
        reason: status === 'cancelled' ? activity.cancelReason : undefined,
      },
    });

    return sendSuccess(res, 200, 'Activity updated successfully', populated);
  } catch (error) {
    next(error);
  }
};

export const listAllCategories = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find({}).sort({ sortOrder: 1 }).lean(),
      Activity.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((entry) => [entry._id.toString(), entry.count]));

    const categoriesWithCounts = categories.map((category) => ({
      ...category,
      activityCount: countMap.get(category._id.toString()) || 0,
    }));

    return sendSuccess(
      res,
      200,
      'Categories retrieved successfully',
      categoriesWithCounts
    );
  } catch (error) {
    next(error);
  }
};

export const listAuditLogs = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const action = typeof req.query.action === 'string' ? req.query.action : '';
    const targetType =
      typeof req.query.targetType === 'string' ? req.query.targetType : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const filter: Record<string, unknown> = {};

    if (action) filter.action = action;
    if (targetType) filter.targetType = targetType;

    if (search) {
      const term = escapeRegex(search);
      filter.$or = [
        { actorEmail: { $regex: term, $options: 'i' } },
        { targetLabel: { $regex: term, $options: 'i' } },
      ];
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('actor', 'fullName username email')
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return paginated(res, 'Audit logs retrieved successfully', logs, total, page, limit);
  } catch (error) {
    next(error);
  }
};

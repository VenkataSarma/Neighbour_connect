import { Response, NextFunction } from 'express';
import Notification from '../models/Notification';
import Connection from '../models/Connection';
import User from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getPagination, getPaginationMeta } from '../utils/pagination';

/**
 * Older connection notifications can stay on "connection_request" even after
 * the request was accepted/declined. Reconcile them from the connection record
 * whenever notifications are read so the tab always shows the real state.
 */
const reconcileConnectionNotifications = async (userId: string): Promise<void> => {
  const pending = await Notification.find({
    recipient: userId,
    type: 'connection_request',
    'data.connectionId': { $exists: true },
  })
    .select('data')
    .lean();

  if (!pending.length) return;

  const connectionIds = pending.map((notification) =>
    notification.data.connectionId.toString()
  );
  const connections = await Connection.find({ _id: { $in: connectionIds } })
    .select('status requester')
    .lean();
  const connectionById = new Map(
    connections.map((connection) => [connection._id.toString(), connection])
  );

  const requesterIds = Array.from(
    new Set(connections.map((connection) => connection.requester.toString()))
  );
  const users = await User.find({ _id: { $in: requesterIds } })
    .select('fullName username')
    .lean();
  const nameByUser = new Map(
    users.map((user) => [
      user._id.toString(),
      user.fullName || user.username || 'Someone',
    ])
  );

  await Promise.all(
    pending.map(async (notification) => {
      const connection = connectionById.get(notification.data.connectionId.toString());
      if (!connection || !['accepted', 'rejected'].includes(connection.status)) return;

      const name = nameByUser.get(connection.requester.toString()) || 'Someone';
      const update =
        connection.status === 'accepted'
          ? {
              type: 'connection_accepted',
              title: 'Connection request accepted',
              body: `You and ${name} are now connected.`,
              isRead: false,
            }
          : {
              type: 'request_rejected',
              title: 'Connection request declined',
              body: `You declined ${name}'s connection request.`,
              isRead: false,
            };

      await Notification.updateOne({ _id: notification._id }, { $set: update });
    })
  );
};

export const getNotifications = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const { page, limit, skip } = getPagination(req.query);
    const { isRead } = req.query;

    if (userId) await reconcileConnectionNotifications(userId);

    const filter: any = { recipient: userId };
    if (isRead !== undefined) {
      filter.isRead = isRead === 'true';
    }

    const total = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .populate('sender', 'fullName username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const meta = getPaginationMeta(total, page, limit);

    return sendSuccess(res, 200, 'Notifications retrieved successfully', notifications, meta);
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const notificationId = req.params.id;

    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: userId,
    });

    if (!notification) {
      return sendError(res, 404, 'Notification not found');
    }

    notification.isRead = true;
    await notification.save();

    return sendSuccess(res, 200, 'Notification marked as read', notification);
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    await Notification.updateMany(
      { recipient: userId, isRead: false },
      { $set: { isRead: true } }
    );

    return sendSuccess(res, 200, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const notificationId = req.params.id;

    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: userId,
    });

    if (!notification) {
      return sendError(res, 404, 'Notification not found');
    }

    await notification.deleteOne();

    return sendSuccess(res, 200, 'Notification deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    if (userId) await reconcileConnectionNotifications(userId);

    const count = await Notification.countDocuments({
      recipient: userId,
      isRead: false,
    });

    return sendSuccess(res, 200, 'Unread count retrieved successfully', { count });
  } catch (error) {
    next(error);
  }
};

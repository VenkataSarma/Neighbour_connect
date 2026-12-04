import { Response, NextFunction } from 'express';
import Connection from '../models/Connection';
import Notification from '../models/Notification';
import User from '../models/User';
import UserProfile from '../models/UserProfile';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { emitToUser } from '../socket';
import { findDirectConversation } from '../utils/directChat';

export const sendConnectionRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const requesterId = req.user?.userId;
    const recipientId = req.params.userId;
    const { message } = req.body;

    if (requesterId === recipientId) {
      return sendError(res, 400, 'Cannot send connection request to yourself');
    }

    // Check if connection already exists
    const existingConnection = await Connection.findOne({
      $or: [
        { requester: requesterId, recipient: recipientId },
        { requester: recipientId, recipient: requesterId },
      ],
    });

    if (existingConnection) {
      return sendError(res, 400, 'Connection request already exists');
    }

    const connection = await Connection.create({
      requester: requesterId,
      recipient: recipientId,
      status: 'pending',
      message,
    });

    const populatedConnection = await Connection.findById(connection._id)
      .populate('requester', 'fullName username')
      .populate('recipient', 'fullName username');

    // Let the recipient know a request is waiting for them.
    const requester = await User.findById(requesterId).select('fullName username');
    const requesterName = requester?.fullName || requester?.username || 'Someone';
    await Notification.create({
      recipient: recipientId,
      sender: requesterId,
      type: 'connection_request',
      title: 'New connection request',
      body: `${requesterName} wants to connect with you`,
      data: { userId: requesterId, connectionId: connection._id.toString() },
    });

    return sendSuccess(res, 201, 'Connection request sent successfully', populatedConnection);
  } catch (error) {
    next(error);
  }
};

export const acceptConnection = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const connectionId = req.params.id;

    const connection = await Connection.findById(connectionId);

    if (!connection) {
      return sendError(res, 404, 'Connection request not found');
    }

    // Verify user is the recipient
    if (connection.recipient.toString() !== userId) {
      return sendError(res, 403, 'You can only accept requests sent to you');
    }

    if (connection.status !== 'pending') {
      return sendError(res, 400, 'Connection request is not pending');
    }

    connection.status = 'accepted';
    await connection.save();

    // An outstanding message request becomes a normal chat as soon as the two
    // users are connected, even if it was accepted from Notifications/People.
    const directConversation = await findDirectConversation(
      connection.requester.toString(),
      connection.recipient.toString()
    );
    if (directConversation) {
      directConversation.mode = 'normal';
      directConversation.requestStatus = 'accepted';
      directConversation.isActive = true;
      await directConversation.save();
      emitToUser(connection.requester.toString(), 'message_request_update', {
        conversationId: directConversation._id.toString(),
        requestStatus: 'accepted',
      });
      emitToUser(connection.recipient.toString(), 'message_request_update', {
        conversationId: directConversation._id.toString(),
        requestStatus: 'accepted',
      });
    }

    // Update connection counts
    await UserProfile.findOneAndUpdate(
      { user: connection.requester },
      { $inc: { connectionsCount: 1 } }
    );
    await UserProfile.findOneAndUpdate(
      { user: connection.recipient },
      { $inc: { connectionsCount: 1 } }
    );

    const [requester, accepter] = await Promise.all([
      User.findById(connection.requester).select('fullName username'),
      User.findById(userId).select('fullName username'),
    ]);
    const requesterName = requester?.fullName || requester?.username || 'Someone';
    const accepterName = accepter?.fullName || accepter?.username || 'Someone';

    // Turn the recipient's pending request card into the accepted record.
    await Notification.updateOne(
      { type: 'connection_request', 'data.connectionId': connectionId },
      {
        $set: {
          type: 'connection_accepted',
          title: 'Connection request accepted',
          body: `You and ${requesterName} are now connected.`,
          isRead: false,
        },
      }
    );

    // Let the person who sent the request know it was accepted.
    await Notification.create({
      recipient: connection.requester,
      sender: userId,
      type: 'connection_accepted',
      title: 'Connection request accepted',
      body: `${accepterName} accepted your connection request. You are now connected.`,
      data: { userId, connectionId },
    });

    return sendSuccess(res, 200, 'Connection accepted successfully', connection);
  } catch (error) {
    next(error);
  }
};

export const rejectConnection = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const connectionId = req.params.id;

    const connection = await Connection.findById(connectionId);

    if (!connection) {
      return sendError(res, 404, 'Connection request not found');
    }

    if (connection.recipient.toString() !== userId) {
      return sendError(res, 403, 'You can only reject requests sent to you');
    }

    if (connection.status !== 'pending') {
      return sendError(res, 400, 'Connection request is not pending');
    }

    connection.status = 'rejected';
    await connection.save();

    const requester = await User.findById(connection.requester).select('fullName username');
    const requesterName = requester?.fullName || requester?.username || 'Someone';

    // Update the pending card so it no longer offers Accept/Decline buttons.
    await Notification.updateOne(
      { type: 'connection_request', 'data.connectionId': connectionId },
      {
        $set: {
          type: 'request_rejected',
          title: 'Connection request declined',
          body: `You declined ${requesterName}'s connection request.`,
          isRead: false,
        },
      }
    );

    return sendSuccess(res, 200, 'Connection rejected successfully');
  } catch (error) {
    next(error);
  }
};

export const removeConnection = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const connectionId = req.params.id;

    const connection = await Connection.findById(connectionId);

    if (!connection) {
      return sendError(res, 404, 'Connection not found');
    }

    const isRequester = connection.requester.toString() === userId;
    const isRecipient = connection.recipient.toString() === userId;

    if (!isRequester && !isRecipient) {
      return sendError(res, 403, 'You can only remove your own connections');
    }

    if (connection.status === 'accepted') {
      // Decrement connection counts
      await UserProfile.findOneAndUpdate(
        { user: connection.requester },
        { $inc: { connectionsCount: -1 } }
      );
      await UserProfile.findOneAndUpdate(
        { user: connection.recipient },
        { $inc: { connectionsCount: -1 } }
      );

      // Existing chats return to request mode when the connection is removed.
      const directConversation = await findDirectConversation(
        connection.requester.toString(),
        connection.recipient.toString()
      );
      if (directConversation) {
        directConversation.mode = 'request';
        directConversation.requestStatus = 'pending';
        directConversation.requestSender =
          directConversation.requestSender ?? connection.requester;
        directConversation.isActive = true;
        await directConversation.save();
        emitToUser(connection.requester.toString(), 'message_request_update', {
          conversationId: directConversation._id.toString(),
          requestStatus: 'pending',
        });
        emitToUser(connection.recipient.toString(), 'message_request_update', {
          conversationId: directConversation._id.toString(),
          requestStatus: 'pending',
        });
      }
    }

    // Remove the invite notification too, so the recipient cannot act on a
    // request that no longer exists.
    await Notification.deleteMany({
      type: { $in: ['connection_request', 'connection_accepted', 'request_rejected'] },
      'data.connectionId': connectionId,
    });

    await connection.deleteOne();

    return sendSuccess(res, 200, 'Connection removed successfully');
  } catch (error) {
    next(error);
  }
};

export const getConnections = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    const connections = await Connection.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: 'accepted',
    })
      .populate('requester', 'fullName username')
      .populate('recipient', 'fullName username')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Connections retrieved successfully', connections);
  } catch (error) {
    next(error);
  }
};

export const getPendingRequests = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    const requests = await Connection.find({
      recipient: userId,
      status: 'pending',
    })
      .populate('requester', 'fullName username')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Pending requests retrieved successfully', requests);
  } catch (error) {
    next(error);
  }
};

export const getSentRequests = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    const requests = await Connection.find({
      requester: userId,
      status: 'pending',
    })
      .populate('recipient', 'fullName username')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Sent requests retrieved successfully', requests);
  } catch (error) {
    next(error);
  }
};

export const checkConnectionStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const targetUserId = req.params.userId;

    const connection = await Connection.findOne({
      $or: [
        { requester: userId, recipient: targetUserId },
        { requester: targetUserId, recipient: userId },
      ],
    });

    if (!connection) {
      return sendSuccess(res, 200, 'Connection status retrieved', { status: 'none' });
    }

    return sendSuccess(res, 200, 'Connection status retrieved', {
      status: connection.status,
      isRequester: connection.requester.toString() === userId,
      connectionId: connection._id.toString(),
    });
  } catch (error) {
    next(error);
  }
};

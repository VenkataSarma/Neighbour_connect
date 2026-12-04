import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Conversation, { IConversation } from '../models/Conversation';
import Message from '../models/Message';
import Notification from '../models/Notification';
import User from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getPagination, getPaginationMeta } from '../utils/pagination';
import { emitToConversation, emitToUser } from '../socket';
import {
  findAcceptedConnection,
  findDirectConversation,
  getDirectChatState,
  serializeConversation,
} from '../utils/directChat';

const withConversationDetails = <T extends mongoose.Query<any, any>>(query: T): T =>
  query
    .populate('participants', 'fullName username')
    .populate('activity', 'title')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'fullName username' },
    }) as T;

const userName = (user: { fullName?: string; username?: string } | null): string =>
  user?.fullName || user?.username || 'Someone';

const requestNotificationFilter = (conversationId: string, recipientId: string) => ({
  type: 'new_message',
  recipient: recipientId,
  'data.conversationId': conversationId,
});

const notifyMessageRequest = async (
  conversationId: string,
  senderId: string,
  recipientId: string,
  body: string,
  title = 'New message request'
): Promise<void> => {
  const sender = await User.findById(senderId).select('fullName username');
  const existing = await Notification.findOne(
    requestNotificationFilter(conversationId, recipientId)
  );

  if (existing) {
    await Notification.updateOne(
      { _id: existing._id },
      {
        $set: {
          sender: senderId,
          title,
          body,
          isRead: false,
          data: { conversationId, userId: senderId },
        },
      }
    );
    return;
  }

  await Notification.create({
    recipient: recipientId,
    sender: senderId,
    type: 'new_message',
    title,
    body,
    data: { conversationId, userId: senderId },
  });
};

const emitConversationUpdate = (
  conversation: IConversation,
  payload: Record<string, unknown>
): void => {
  const conversationId = conversation._id.toString();
  (conversation.participants as any[]).forEach((participant) => {
    const participantId = participant?._id?.toString?.() ?? participant?.toString?.();
    if (!participantId) return;
    emitToUser(participantId, 'message_update', {
      conversationId,
      unreadCount: conversation.unreadCounts?.get(participantId) ?? 0,
      ...payload,
    });
  });
};

export const getConversations = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    const conversations = await withConversationDetails(
      Conversation.find({
        participants: userId,
        isActive: true,
      })
    ).sort({ lastMessageAt: -1 });

    const conversationsWithState = await Promise.all(
      conversations.map((conversation) => serializeConversation(conversation, userId!))
    );

    return sendSuccess(res, 200, 'Conversations retrieved successfully', conversationsWithState);
  } catch (error) {
    next(error);
  }
};

export const getConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const conversationId = req.params.id;
    const { page, limit, skip } = getPagination(req.query);

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return sendError(res, 400, 'Invalid conversation id');
    }

    const conversation = await withConversationDetails(
      Conversation.findById(conversationId)
    );

    if (!conversation) {
      return sendError(res, 404, 'Conversation not found');
    }

    if (
      !(conversation.participants as any[]).some(
        (participant) =>
          (participant?._id?.toString?.() ?? participant?.toString?.()) === userId
      )
    ) {
      return sendError(res, 403, 'You are not a participant in this conversation');
    }

    const serialized = await serializeConversation(conversation, userId!);

    const total = await Message.countDocuments({ conversation: conversationId, isDeleted: false });
    const messages = await Message.find({ conversation: conversationId, isDeleted: false })
      .populate('sender', 'fullName username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const meta = getPaginationMeta(total, page, limit);

    return sendSuccess(res, 200, 'Conversation retrieved successfully', {
      conversation: serialized,
      messages: messages.reverse(),
      meta,
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const conversationId = req.params.id;
    const { content, type = 'text', imageUrl } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return sendError(res, 400, 'Invalid conversation id');
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return sendError(res, 404, 'Conversation not found');
    }

    if (
      !(conversation.participants as any[]).some(
        (participant) => participant?.toString?.() === userId
      )
    ) {
      return sendError(res, 403, 'You are not a participant in this conversation');
    }

    let state = await getDirectChatState(conversation, userId!);

    // Older direct chats created before requests existed become request chats
    // as soon as someone tries to message a non-connection.
    if (state.isDirect && !state.isConnected && !state.isRequest && !conversation.requestSender) {
      conversation.mode = 'request';
      conversation.requestStatus = 'pending';
      conversation.requestSender = new mongoose.Types.ObjectId(userId);
      await conversation.save();
      state = await getDirectChatState(conversation, userId!);
    }

    if (!state.canSend) {
      if (state.requestStatus === 'pending' && state.needsResponse) {
        return sendError(res, 403, 'Accept the message request before replying.');
      }
      return sendError(res, 403, 'This message request is closed. Send a new request first.');
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: userId,
      content: String(content).trim(),
      type,
      imageUrl,
      readBy: [userId],
    });

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();

    (conversation.participants as any[]).forEach((participant) => {
      const participantId = participant?.toString?.();
      if (!participantId || participantId === userId) return;
      const currentCount = conversation.unreadCounts.get(participantId) || 0;
      conversation.unreadCounts.set(participantId, currentCount + 1);
    });

    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      'sender',
      'fullName username'
    );
    const payload = {
      ...populatedMessage!.toObject(),
      conversation: conversationId,
    };

    emitToConversation(conversationId, 'new_message', payload);
    emitConversationUpdate(conversation, { lastMessage: payload });

    if (state.isRequest && state.requestStatus === 'pending' && state.otherUserId) {
      const sender = await User.findById(userId).select('fullName username');
      await Notification.updateOne(
        requestNotificationFilter(conversationId, state.otherUserId),
        {
          $set: {
            title: 'New message request',
            body: `${userName(sender)}: ${String(content).trim().slice(0, 140)}`,
            isRead: false,
          },
        }
      );
    }

    return sendSuccess(res, 201, 'Message sent successfully', populatedMessage);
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
    const conversationId = req.params.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return sendError(res, 404, 'Conversation not found');
    }

    if (
      !(conversation.participants as any[]).some(
        (participant) => participant?.toString?.() === userId
      )
    ) {
      return sendError(res, 403, 'You are not a participant in this conversation');
    }

    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: userId },
        readBy: { $ne: userId },
      },
      { $addToSet: { readBy: userId } }
    );

    conversation.unreadCounts.set(userId!, 0);
    await conversation.save();

    emitToConversation(conversationId, 'messages_read', { userId });
    emitToUser(userId!, 'message_update', { conversationId, unreadCount: 0 });

    return sendSuccess(res, 200, 'Messages marked as read');
  } catch (error) {
    next(error);
  }
};

export const startDirectConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const otherUserId = req.params.userId;

    if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
      return sendError(res, 400, 'Invalid user id');
    }
    if (userId === otherUserId) {
      return sendError(res, 400, 'Cannot start conversation with yourself');
    }

    const otherUser = await User.findById(otherUserId).select('fullName username');
    if (!otherUser) {
      return sendError(res, 404, 'User not found');
    }

    const connected = await findAcceptedConnection(userId!, otherUserId);
    let conversation = await findDirectConversation(userId!, otherUserId);

    if (!conversation) {
      conversation = await Conversation.create({
        type: 'direct',
        participants: [userId, otherUserId],
        isActive: true,
        mode: connected ? 'normal' : 'request',
        requestStatus: connected ? 'none' : 'pending',
        ...(connected ? {} : { requestSender: new mongoose.Types.ObjectId(userId) }),
      });
    }

    let changed = false;
    if (connected) {
      if (conversation.mode !== 'normal' || conversation.requestStatus !== 'accepted') {
        conversation.mode = 'normal';
        conversation.requestStatus = 'accepted';
        changed = true;
      }
    } else if (
      conversation.mode === 'normal' ||
      ['none', 'declined', 'ignored'].includes(conversation.requestStatus) ||
      !conversation.requestSender ||
      !conversation.isActive
    ) {
      conversation.mode = 'request';
      conversation.requestStatus = 'pending';
      conversation.requestSender = new mongoose.Types.ObjectId(userId);
      conversation.isActive = true;
      changed = true;
    }

    if (changed) await conversation.save();

    const populatedConversation = await withConversationDetails(
      Conversation.findById(conversation._id)
    );
    if (!populatedConversation) {
      return sendError(res, 404, 'Conversation not found');
    }
    conversation = populatedConversation;

    if (!connected && changed) {
      await notifyMessageRequest(
        conversation._id.toString(),
        userId!,
        otherUserId,
        `${userName(await User.findById(userId).select('fullName username'))} wants to message you.`
      );
      emitToUser(otherUserId, 'message_request_update', {
        conversationId: conversation._id.toString(),
        requestStatus: 'pending',
      });
    }

    return sendSuccess(
      res,
      200,
      'Conversation retrieved successfully',
      await serializeConversation(conversation, userId!)
    );
  } catch (error) {
    next(error);
  }
};

const respondToMessageRequest = (action: 'accept' | 'ignore' | 'decline') =>
  async (req: AuthRequest, res: Response, next: NextFunction): Promise<void | Response> => {
    try {
      const userId = req.user?.userId;
      const conversationId = req.params.id;

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        return sendError(res, 404, 'Conversation not found');
      }
      if (conversation.type !== 'direct') {
        return sendError(res, 400, 'This is not a direct conversation');
      }
      if (conversation.requestSender?.toString() === userId) {
        return sendError(res, 403, 'Only the recipient can respond to a message request');
      }
      if (conversation.requestStatus !== 'pending' || conversation.mode !== 'request') {
        return sendError(res, 400, 'There is no pending message request');
      }

      conversation.requestStatus =
        action === 'accept' ? 'accepted' : action === 'ignore' ? 'ignored' : 'declined';
      conversation.mode = action === 'accept' ? 'normal' : 'request';
      conversation.isActive = action !== 'ignore';
      await conversation.save();

      const senderId = conversation.requestSender?.toString();
      if (senderId) {
        emitToUser(senderId, 'message_request_update', {
          conversationId,
          requestStatus: conversation.requestStatus,
        });
      }

      await Notification.updateOne(
        requestNotificationFilter(conversationId, userId!),
        {
          $set: {
            title:
              action === 'accept'
                ? 'Message request accepted'
                : action === 'decline'
                  ? 'Message request declined'
                  : 'Message request ignored',
            body:
              action === 'accept'
                ? 'You can now chat normally.'
                : `You ${action === 'decline' ? 'declined' : 'ignored'} this message request.`,
            isRead: false,
          },
        }
      );

      const populated = await withConversationDetails(Conversation.findById(conversationId));
      if (!populated) {
        return sendError(res, 404, 'Conversation not found');
      }
      return sendSuccess(
        res,
        200,
        `Message request ${action === 'accept' ? 'accepted' : action === 'decline' ? 'declined' : 'ignored'}`,
        await serializeConversation(populated, userId!)
      );
    } catch (error) {
      next(error);
    }
  };

export const acceptMessageRequest = respondToMessageRequest('accept');
export const ignoreMessageRequest = respondToMessageRequest('ignore');
export const declineMessageRequest = respondToMessageRequest('decline');

export const withdrawMessageRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return sendError(res, 404, 'Conversation not found');
    }
    if (conversation.requestSender?.toString() !== userId) {
      return sendError(res, 403, 'Only the sender can withdraw this request');
    }
    if (conversation.requestStatus !== 'pending') {
      return sendError(res, 400, 'There is no pending message request');
    }

    conversation.requestStatus = 'none';
    conversation.mode = 'request';
    conversation.isActive = false;
    await conversation.save();

    const recipientId = getRecipient(conversation, userId!);
    if (recipientId) {
      emitToUser(recipientId, 'message_request_update', {
        conversationId: conversation._id.toString(),
        requestStatus: 'none',
      });
    }
    await Notification.deleteMany(
      requestNotificationFilter(conversation._id.toString(), recipientId ?? '')
    );

    return sendSuccess(res, 200, 'Message request withdrawn');
  } catch (error) {
    next(error);
  }
};

export const resendMessageRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return sendError(res, 404, 'Conversation not found');
    }
    if (conversation.type !== 'direct') {
      return sendError(res, 400, 'This is not a direct conversation');
    }
    if (conversation.requestSender?.toString() !== userId) {
      return sendError(res, 403, 'Only the sender can resend this request');
    }

    conversation.mode = 'request';
    conversation.requestStatus = 'pending';
    conversation.isActive = true;
    await conversation.save();

    const recipientId = getRecipient(conversation, userId!);
    if (recipientId) {
      await notifyMessageRequest(
        conversation._id.toString(),
        userId!,
        recipientId,
        `${userName(await User.findById(userId).select('fullName username'))} sent another message request.`
      );
      emitToUser(recipientId, 'message_request_update', {
        conversationId: conversation._id.toString(),
        requestStatus: 'pending',
      });
    }

    const populated = await withConversationDetails(Conversation.findById(conversation._id));
    if (!populated) {
      return sendError(res, 404, 'Conversation not found');
    }
    return sendSuccess(
      res,
      200,
      'Message request sent again',
      await serializeConversation(populated, userId!)
    );
  } catch (error) {
    next(error);
  }
};

const getRecipient = (conversation: IConversation, senderId: string): string | null => {
  const participant = (conversation.participants as any[]).find(
    (item) => (item?._id?.toString?.() ?? item?.toString?.()) !== senderId
  );
  if (!participant) return null;
  return participant?._id?.toString?.() ?? participant?.toString?.() ?? null;
};

export const getOrCreateActivityConversation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activityId = req.params.activityId;
    const conversation = await withConversationDetails(
      Conversation.findOne({
        type: 'activity_group',
        activity: activityId,
      })
    );

    if (!conversation) {
      return sendError(res, 404, 'Activity conversation not found');
    }

    return sendSuccess(res, 200, 'Activity conversation retrieved successfully', conversation);
  } catch (error) {
    next(error);
  }
};

import { Response, NextFunction } from 'express';
import Activity from '../models/Activity';
import ActivityParticipant from '../models/ActivityParticipant';
import Conversation from '../models/Conversation';
import UserProfile from '../models/UserProfile';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import {
  organizerIdOf,
  syncActivityParticipants,
} from '../utils/participants';

/** Undo the participant count, chat membership and history for one join. */
const rollbackJoin = async (activity: any, userId: string): Promise<void> => {
  await Activity.findOneAndUpdate(
    { _id: activity._id, currentParticipants: { $gt: 0 } },
    {
      $inc: { currentParticipants: -1 },
      $set: { status: activity.status === 'full' ? 'open' : activity.status },
    }
  );
  await Conversation.findOneAndUpdate(
    { activity: activity._id, type: 'activity_group' },
    { $pull: { participants: userId } }
  );
  await UserProfile.findOneAndUpdate(
    { user: userId, activitiesJoined: { $gt: 0 } },
    { $inc: { activitiesJoined: -1 } }
  );
};

export const joinActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activityId = req.params.id;
    const userId = req.user?.userId;
    const { message } = req.body;

    const activity = await Activity.findById(activityId);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    // Check if activity is still open
    if (activity.status !== 'open') {
      return sendError(res, 400, `Cannot join ${activity.status} activity`);
    }

    // Check if organizer
    if (activity.organizer.toString() === userId) {
      return sendError(res, 400, 'Cannot join your own activity');
    }

    // A previous leave/reject/cancel record can be reactivated; an active one
    // means the user is already in (or waiting for) this activity.
    const existingParticipant = await ActivityParticipant.findOne({
      activity: activityId,
      user: userId,
    });

    const activeStatuses = ['interested', 'pending', 'accepted', 'completed'];
    if (existingParticipant && activeStatuses.includes(existingParticipant.status)) {
      return sendError(res, 400, 'You have already joined or requested to join this activity');
    }

    // Check if activity is full
    if (activity.currentParticipants >= activity.maxParticipants) {
      return sendError(res, 400, 'Activity is full');
    }

    // Determine status based on participation type
    const status: 'pending' | 'accepted' =
      activity.participationType === 'open' ? 'accepted' : 'pending';

    // Count the join immediately, whether it is auto-accepted or awaiting
    // approval, so the activity card and the user's stats update at once.
    const updated = await Activity.findOneAndUpdate(
      { _id: activityId, currentParticipants: { $lt: activity.maxParticipants } },
      { $inc: { currentParticipants: 1 } },
      { new: true }
    );

    if (!updated) {
      return sendError(res, 400, 'Activity is full');
    }

    await Conversation.findOneAndUpdate(
      { activity: activityId, type: 'activity_group' },
      { $addToSet: { participants: userId } }
    );

    if (updated.currentParticipants >= updated.maxParticipants) {
      updated.status = 'full';
      await updated.save();
    }

    await UserProfile.findOneAndUpdate(
      { user: userId },
      { $inc: { activitiesJoined: 1 } }
    );

    // Reuse the old record when rejoining so the unique (activity, user) index
    // is not violated.
    let participant;
    if (existingParticipant) {
      existingParticipant.status = status;
      existingParticipant.message = message;
      existingParticipant.respondedAt = undefined;
      participant = await existingParticipant.save();
    } else {
      participant = await ActivityParticipant.create({
        activity: activityId,
        user: userId,
        status,
        message,
      });
    }

    const populatedParticipant = await ActivityParticipant.findById(participant._id)
      .populate('user', 'fullName username')
      .populate('activity', 'title');

    return sendSuccess(
      res,
      201,
      status === 'accepted'
        ? 'You joined this activity. Participant count and your activity history are updated.'
        : 'Join request sent. The organizer will review it.',
      populatedParticipant
    );
  } catch (error) {
    next(error);
  }
};

export const leaveActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activityId = req.params.id;
    const userId = req.user?.userId;

    const participant = await ActivityParticipant.findOne({
      activity: activityId,
      user: userId,
    });

    if (!participant || !['accepted', 'pending', 'completed'].includes(participant.status)) {
      return sendError(res, 404, 'You are not part of this activity');
    }

    const activity = await Activity.findById(activityId);
    if (activity) {
      await rollbackJoin(activity, userId as string);
    }

    participant.status = 'left';
    await participant.save();

    return sendSuccess(res, 200, 'Successfully left activity');
  } catch (error) {
    next(error);
  }
};

export const cancelRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activityId = req.params.id;
    const userId = req.user?.userId;

    const participant = await ActivityParticipant.findOne({
      activity: activityId,
      user: userId,
      status: 'pending',
    });

    if (!participant) {
      return sendError(res, 404, 'No pending request found');
    }

    participant.status = 'cancelled';
    await participant.save();

    const activity = await Activity.findById(activityId);
    if (activity) {
      await rollbackJoin(activity, userId as string);
    }

    return sendSuccess(res, 200, 'Request cancelled successfully');
  } catch (error) {
    next(error);
  }
};

export const approveParticipant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { activityId, userId } = req.params;

    const activity = await Activity.findById(activityId);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    // Check if requester is organizer
    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can approve participants');
    }

    const participant = await ActivityParticipant.findOne({
      activity: activityId,
      user: userId,
      status: 'pending',
    });

    if (!participant) {
      return sendError(res, 404, 'Pending participant not found');
    }

    // The join was counted when the request was made; approval only confirms it.
    participant.status = 'accepted';
    participant.respondedAt = new Date();
    await participant.save();

    await Conversation.findOneAndUpdate(
      { activity: activityId, type: 'activity_group' },
      { $addToSet: { participants: userId } }
    );

    return sendSuccess(res, 200, 'Participant approved successfully', participant);
  } catch (error) {
    next(error);
  }
};

export const rejectParticipant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { activityId, userId } = req.params;

    const activity = await Activity.findById(activityId);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can reject participants');
    }

    const participant = await ActivityParticipant.findOne({
      activity: activityId,
      user: userId,
      status: 'pending',
    });

    if (!participant) {
      return sendError(res, 404, 'Pending participant not found');
    }

    participant.status = 'rejected';
    participant.respondedAt = new Date();
    await participant.save();

    await rollbackJoin(activity, userId);

    return sendSuccess(res, 200, 'Participant rejected successfully');
  } catch (error) {
    next(error);
  }
};

export const removeParticipant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { activityId, userId } = req.params;

    const activity = await Activity.findById(activityId);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can remove participants');
    }

    const participant = await ActivityParticipant.findOne({
      activity: activityId,
      user: userId,
      status: 'accepted',
    });

    if (!participant) {
      return sendError(res, 404, 'Accepted participant not found');
    }

    await rollbackJoin(activity, userId);
    await participant.deleteOne();

    return sendSuccess(res, 200, 'Participant removed successfully');
  } catch (error) {
    next(error);
  }
};

export const getParticipants = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activityId = req.params.id;

    const activity = await Activity.findById(activityId).populate(
      'organizer',
      'fullName username'
    );
    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    // The organizer must always appear in the list, even for older activities
    // that were created before organizer participation was recorded.
    await syncActivityParticipants(activity);

    const records = await ActivityParticipant.find({
      activity: activityId,
      status: { $in: ['accepted', 'pending', 'completed'] },
    })
      .populate('user', 'fullName username')
      .sort({ createdAt: 1 })
      .lean();

    const organizerId = organizerIdOf(activity);
    const validRecords = records.filter((record) => record.user);
    const userIds = validRecords.map((record) => (record.user as any)._id.toString());
    const profiles = await UserProfile.find({ user: { $in: userIds } })
      .select('user profilePhoto')
      .lean();
    const photoByUser = new Map(
      profiles.map((profile) => [profile.user.toString(), profile.profilePhoto])
    );

    const participants = validRecords.map((record) => {
      const id = (record.user as any)._id.toString();
      return {
        _id: record._id,
        user: record.user,
        status: record.status,
        isOrganizer: id === organizerId,
        profilePhoto: photoByUser.get(id),
        joinedAt: record.createdAt,
      };
    });

    // Show the organizer first so the mandatory participant is never missed.
    participants.sort(
      (a, b) =>
        Number(b.isOrganizer) - Number(a.isOrganizer) ||
        new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()
    );

    return sendSuccess(res, 200, 'Participants retrieved successfully', participants);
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
    const activityId = req.params.id;

    // Verify organizer
    const activity = await Activity.findById(activityId);
    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can view pending requests');
    }

    const requests = await ActivityParticipant.find({
      activity: activityId,
      status: 'pending',
    })
      .populate('user', 'fullName username')
      .sort({ createdAt: 1 });

    return sendSuccess(res, 200, 'Pending requests retrieved successfully', requests);
  } catch (error) {
    next(error);
  }
};

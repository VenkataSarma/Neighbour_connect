import { Response, NextFunction } from 'express';
import Activity from '../models/Activity';
import Category from '../models/Category';
import ActivityParticipant from '../models/ActivityParticipant';
import Conversation from '../models/Conversation';
import UserProfile from '../models/UserProfile';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getPagination, getPaginationMeta } from '../utils/pagination';
import {
  syncActivityParticipants,
  syncActivitiesParticipants,
} from '../utils/participants';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

/** Short URL clients use to fetch the real image bytes from MongoDB. */
const buildImagePath = (activityId: string): string =>
  `/activities/${activityId}/image?v=${Date.now()}`;

/** Public route: <img> tags cannot send a Bearer token. */
export const getActivityImage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activity = await Activity.findById(req.params.id).select('+imageData imageMimeType');

    if (!activity?.imageData) {
      return sendError(res, 404, 'Activity image not found');
    }

    res.setHeader('Content-Type', activity.imageMimeType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(activity.imageData);
  } catch (error) {
    next(error);
  }
};

export const createActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;
    const activityData = {
      ...req.body,
      organizer: userId,
      status: 'open',
      // The organizer is always the first participant, so the count starts at 1
      // and becomes 2 as soon as somebody else joins.
      currentParticipants: 1,
    };

    // Verify category exists
    const category = await Category.findById(activityData.category);
    if (!category) {
      return sendError(res, 404, 'Category not found');
    }

    activityData.categoryName = category.name;

    if (req.file) {
      if (!ALLOWED_IMAGE_TYPES.includes(req.file.mimetype)) {
        return sendError(res, 400, 'Only JPEG, PNG and WebP images are allowed');
      }
      activityData.imageData = req.file.buffer;
      activityData.imageMimeType = req.file.mimetype;
    }

    // Create activity. Using a document (rather than Activity.create) lets us
    // derive the image URL from the generated id before the first save.
    const activity = new Activity(activityData);
    if (req.file) {
      activity.image = buildImagePath(activity._id.toString());
    }
    await activity.save();

    // The organizer is a participant too. Recording it explicitly keeps the
    // join/history/counter logic consistent with everyone else's.
    await ActivityParticipant.create({
      activity: activity._id,
      user: userId,
      status: 'accepted',
    });

    // Create activity group conversation
    await Conversation.create({
      type: 'activity_group',
      participants: [userId],
      activity: activity._id,
      isActive: true,
    });

    // Keep the profile counters in sync so the dashboard's "Activities Created"
    // and "Activities Joined" stats reflect the new activity immediately.
    await UserProfile.findOneAndUpdate(
      { user: userId },
      { $inc: { activitiesCreated: 1, activitiesJoined: 1 } }
    );

    const populatedActivity = await Activity.findById(activity._id)
      .populate('organizer', 'fullName username')
      .populate('category', 'name slug icon');

    return sendSuccess(res, 201, 'Activity created successfully', populatedActivity);
  } catch (error) {
    next(error);
  }
};

export const getActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { category, status, search, city, locality } = req.query;

    const filter: any = {};

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (city) filter.city = city;
    if (locality) filter.locality = locality;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Activity.countDocuments(filter);
    const activities = await Activity.find(filter)
      .populate('organizer', 'fullName username')
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Organizer is always a participant; normalise counts before returning.
    await syncActivitiesParticipants(activities);

    // Let the UI show the signed-in user's real participation state per card.
    let statusByActivity = new Map<string, string>();
    if (req.user?.userId && activities.length) {
      const participations = await ActivityParticipant.find({
        activity: { $in: activities.map((activity) => activity._id) },
        user: req.user.userId,
        status: { $in: ['interested', 'pending', 'accepted', 'completed'] },
      })
        .select('activity status')
        .lean();
      statusByActivity = new Map(
        participations.map((participation) => [
          participation.activity.toString(),
          participation.status,
        ])
      );
    }

    const activitiesWithStatus = activities.map((activity) => ({
      ...activity.toObject(),
      userParticipationStatus: statusByActivity.get(activity._id.toString()) ?? null,
    }));

    const meta = getPaginationMeta(total, page, limit);

    return sendSuccess(res, 200, 'Activities retrieved successfully', activitiesWithStatus, meta);
  } catch (error) {
    next(error);
  }
};

export const getActivityById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activity = await Activity.findById(req.params.id)
      .populate('organizer', 'fullName username')
      .populate('category', 'name slug icon');

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    // Keep the organizer in the list and the count based on real participants.
    await syncActivityParticipants(activity);

    const participation = req.user?.userId
      ? await ActivityParticipant.findOne({
          activity: activity._id,
          user: req.user.userId,
          status: { $in: ['interested', 'pending', 'accepted', 'completed'] },
        })
          .select('status')
          .lean()
      : null;

    return sendSuccess(res, 200, 'Activity retrieved successfully', {
      ...activity.toObject(),
      userParticipationStatus: participation?.status ?? null,
    });
  } catch (error) {
    next(error);
  }
};

export const updateActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    // Check if user is organizer
    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can update this activity');
    }

    // Prevent updating cancelled/completed activities
    if (['cancelled', 'completed'].includes(activity.status)) {
      return sendError(res, 400, `Cannot update ${activity.status} activity`);
    }

    const updates: Record<string, unknown> = { ...req.body };

    if (req.file) {
      if (!ALLOWED_IMAGE_TYPES.includes(req.file.mimetype)) {
        return sendError(res, 400, 'Only JPEG, PNG and WebP images are allowed');
      }
      updates.imageData = req.file.buffer;
      updates.imageMimeType = req.file.mimetype;
      updates.image = buildImagePath(req.params.id);
    }

    const updatedActivity = await Activity.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('organizer', 'fullName username').populate('category', 'name slug icon');

    return sendSuccess(res, 200, 'Activity updated successfully', updatedActivity);
  } catch (error) {
    next(error);
  }
};

export const cancelActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { cancelReason } = req.body;
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can cancel this activity');
    }

    if (activity.status === 'cancelled') {
      return sendError(res, 400, 'Activity is already cancelled');
    }

    activity.status = 'cancelled';
    activity.cancelReason = cancelReason;
    await activity.save();

    // Notify all participants (would trigger notification service)

    return sendSuccess(res, 200, 'Activity cancelled successfully', activity);
  } catch (error) {
    next(error);
  }
};

export const deleteActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return sendError(res, 404, 'Activity not found');
    }

    if (activity.organizer.toString() !== req.user?.userId) {
      return sendError(res, 403, 'Only the organizer can delete this activity');
    }

    // Deleting is a full rollback: remove participants and their group chat so
    // the organizer can always reverse a decision, even after people joined.
    const participants = await ActivityParticipant.find({ activity: activity._id })
      .select('user status');
    const joinedUserIds = Array.from(
      new Set(
        participants
          .filter((participant) => ['pending', 'accepted', 'completed'].includes(participant.status))
          .map((participant) => participant.user.toString())
      )
    );

    await ActivityParticipant.deleteMany({ activity: activity._id });
    await Conversation.deleteMany({ activity: activity._id });
    await Activity.findByIdAndDelete(activity._id);

    await Promise.all([
      ...joinedUserIds.map((userId) =>
        UserProfile.findOneAndUpdate(
          { user: userId, activitiesJoined: { $gt: 0 } },
          { $inc: { activitiesJoined: -1 } }
        )
      ),
      UserProfile.findOneAndUpdate(
        { user: activity.organizer, activitiesCreated: { $gt: 0 } },
        { $inc: { activitiesCreated: -1 } }
      ),
    ]);

    return sendSuccess(res, 200, 'Activity deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const getNearbyActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { longitude, latitude, radius = 10000 } = req.query;

    if (!longitude || !latitude) {
      return sendError(res, 400, 'Longitude and latitude are required');
    }

    const activities = await Activity.find({
      status: 'open',
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude as string), parseFloat(latitude as string)],
          },
          $maxDistance: parseInt(radius as string, 10),
        },
      },
    })
      .populate('organizer', 'fullName username')
      .populate('category', 'name slug icon')
      .limit(20);

    await syncActivitiesParticipants(activities);

    return sendSuccess(res, 200, 'Nearby activities retrieved successfully', activities);
  } catch (error) {
    next(error);
  }
};

export const getTodayActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const activities = await Activity.find({
      status: 'open',
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    })
      .populate('organizer', 'fullName username')
      .populate('category', 'name slug icon')
      .sort({ date: 1, startTime: 1 });

    await syncActivitiesParticipants(activities);

    return sendSuccess(res, 200, 'Today\'s activities retrieved successfully', activities);
  } catch (error) {
    next(error);
  }
};

export const getMyActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const activities = await Activity.find({ organizer: req.user?.userId })
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 });

    await syncActivitiesParticipants(activities);

    return sendSuccess(res, 200, 'Your activities retrieved successfully', activities);
  } catch (error) {
    next(error);
  }
};

export const getMyParticipations = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const participations = await ActivityParticipant.find({
      user: req.user?.userId,
      status: { $in: ['accepted', 'pending'] },
    }).populate({
      path: 'activity',
      populate: [
        { path: 'organizer', select: 'fullName username' },
        { path: 'category', select: 'name slug icon' },
      ],
    });

    const activities = participations.map((p) => p.activity);
    await syncActivitiesParticipants(activities);

    return sendSuccess(res, 200, 'Your participations retrieved successfully', activities);
  } catch (error) {
    next(error);
  }
};

export const searchActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { query } = req.query;

    if (!query) {
      return sendError(res, 400, 'Search query is required');
    }

    const activities = await Activity.find({
      status: 'open',
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { tags: { $in: [new RegExp(query as string, 'i')] } },
      ],
    })
      .populate('organizer', 'fullName username')
      .populate('category', 'name slug icon')
      .limit(20);

    await syncActivitiesParticipants(activities);

    return sendSuccess(res, 200, 'Search results retrieved successfully', activities);
  } catch (error) {
    next(error);
  }
};

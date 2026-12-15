import { Response, NextFunction } from 'express';
import UserProfile from '../models/UserProfile';
import User from '../models/User';
import Activity from '../models/Activity';
import ActivityParticipant from '../models/ActivityParticipant';
import Connection from '../models/Connection';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { syncActivitiesParticipants } from '../utils/participants';

const PROFILE_UPDATE_FIELDS = [
  'bio',
  'dateOfBirth',
  'occupation',
  'city',
  'locality',
  'interests',
  'hobbies',
  'skills',
  'languages',
  'availability',
  'preferredCategories',
  'isDiscoverable',
  'profileVisibility',
] as const;

const USER_UPDATE_FIELDS = ['fullName', 'username'] as const;

const populateProfileUser = <T>(query: T): T =>
  (query as any).populate('user', 'fullName username email role phone');

/**
 * Counters can drift when data is created outside the API (seeds, older
 * versions of the app). Re-derive them from the source collections so the
 * dashboard always shows real numbers, including for existing accounts.
 */
const syncProfileCounters = async (profile: any, userId: string): Promise<void> => {
  const [activitiesCreated, activitiesJoined, connectionsCount] = await Promise.all([
    Activity.countDocuments({ organizer: userId }),
    ActivityParticipant.countDocuments({
      user: userId,
      status: { $in: ['pending', 'accepted', 'completed'] },
    }),
    Connection.countDocuments({
      status: 'accepted',
      $or: [{ requester: userId }, { recipient: userId }],
    }),
  ]);

  if (
    profile.activitiesCreated !== activitiesCreated ||
    profile.activitiesJoined !== activitiesJoined ||
    profile.connectionsCount !== connectionsCount
  ) {
    await UserProfile.updateOne(
      { _id: profile._id },
      { $set: { activitiesCreated, activitiesJoined, connectionsCount } }
    );
    profile.activitiesCreated = activitiesCreated;
    profile.activitiesJoined = activitiesJoined;
    profile.connectionsCount = connectionsCount;
  }
};

export const getProfilePhoto = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const profile = await UserProfile.findOne({ user: req.params.userId }).select(
      '+profilePhotoData profilePhotoMimeType'
    );

    if (!profile?.profilePhotoData) {
      return sendError(res, 404, 'Profile photo not found');
    }

    res.setHeader('Content-Type', profile.profilePhotoMimeType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(profile.profilePhotoData);
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const profile = await populateProfileUser(
      UserProfile.findOne({ user: req.params.userId })
    );

    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    await syncProfileCounters(profile, req.params.userId);
    return sendSuccess(res, 200, 'Profile retrieved successfully', profile);
  } catch (error) {
    next(error);
  }
};

export const getMyProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const profile = await populateProfileUser(
      UserProfile.findOne({ user: req.user?.userId })
    );

    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    await syncProfileCounters(profile, req.user?.userId as string);
    return sendSuccess(res, 200, 'Profile retrieved successfully', profile);
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.user?.userId;

    // Identity fields live in the users collection, not in userprofiles.
    const userUpdates: Record<string, string> = {};
    for (const field of USER_UPDATE_FIELDS) {
      const value = req.body[field];
      if (typeof value === 'string' && value.trim()) {
        userUpdates[field] = field === 'username' ? value.trim().toLowerCase() : value.trim();
      }
    }

    if (userUpdates.username) {
      const taken = await User.findOne({ username: userUpdates.username, _id: { $ne: userId } });
      if (taken) {
        return sendError(res, 400, 'Username already taken');
      }
    }

    if (Object.keys(userUpdates).length) {
      await User.findByIdAndUpdate(userId, { $set: userUpdates });
    }

    // Whitelist so counters, privacy bypasses and the linked user id cannot be overwritten.
    const profileUpdates: Record<string, unknown> = {};
    for (const field of PROFILE_UPDATE_FIELDS) {
      if (req.body[field] !== undefined) {
        profileUpdates[field] = req.body[field];
      }
    }

    if (typeof profileUpdates.dateOfBirth === 'string') {
      const parsed = new Date(profileUpdates.dateOfBirth);
      if (Number.isNaN(parsed.getTime())) {
        return sendError(res, 400, 'Invalid date of birth');
      }
      profileUpdates.dateOfBirth = parsed;
    }

    let profile: any = null;
    if (Object.keys(profileUpdates).length) {
      profile = await populateProfileUser(
        UserProfile.findOneAndUpdate(
          { user: userId },
          { $set: profileUpdates },
          { new: true, runValidators: true }
        )
      );
    } else {
      profile = await populateProfileUser(UserProfile.findOne({ user: userId }));
    }

    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Profile updated successfully', profile);
  } catch (error) {
    next(error);
  }
};

export const updateProfilePhoto = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    if (!req.file) {
      return sendError(res, 400, 'No image file provided');
    }

    const userId = req.user?.userId;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return sendError(res, 400, 'Only JPEG, PNG and WebP images are allowed');
    }

    // The image bytes live in MongoDB with the rest of the profile.
    // The string below is just the URL clients use to fetch those bytes.
    const photoPath = `/profile/${userId}/photo?v=${Date.now()}`;

    const profile = await populateProfileUser(
      UserProfile.findOneAndUpdate(
        { user: userId },
        {
          $set: {
            profilePhoto: photoPath,
            profilePhotoData: req.file.buffer,
            profilePhotoMimeType: req.file.mimetype,
          },
        },
        { new: true, runValidators: true }
      )
    );

    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Profile photo updated successfully', {
      profilePhoto: photoPath,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark the one-time profile setup as finished. The popup shown right after a
 * login (especially the first Google sign-in) is driven by this flag, so it
 * never appears again once the user saves their details and location.
 */
export const completeOnboarding = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user?.userId },
      { $set: { onboardingCompleted: true, onboardingStep: 10 } },
      { new: true, runValidators: true }
    );

    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Onboarding completed', profile);
  } catch (error) {
    next(error);
  }
};

export const completeOnboardingStep = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const step = Number(req.params.step);
    const { data } = req.body;
    const userId = req.user?.userId;

    if (!step || step < 1 || step > 10) {
      return sendError(res, 400, 'Invalid onboarding step');
    }

    const profile = await UserProfile.findOneAndUpdate(
      { user: userId },
      {
        $set: {
          ...data,
          onboardingStep: step + 1,
          onboardingCompleted: step === 10,
        },
      },
      { new: true }
    );

    return sendSuccess(res, 200, `Onboarding step ${step} completed`, profile);
  } catch (error) {
    next(error);
  }
};

export const updateAvailability = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { availability } = req.body;
    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user?.userId },
      { $set: { availability } },
      { new: true, runValidators: true }
    );

    return sendSuccess(res, 200, 'Availability updated successfully', profile);
  } catch (error) {
    next(error);
  }
};

export const updatePrivacySettings = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { isDiscoverable, profileVisibility } = req.body;
    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user?.userId },
      { $set: { isDiscoverable, profileVisibility } },
      { new: true, runValidators: true }
    );

    return sendSuccess(res, 200, 'Privacy settings updated successfully', profile);
  } catch (error) {
    next(error);
  }
};

export const updateLocation = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { coordinates, locality, city } = req.body;
    if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) {
      return sendError(res, 400, 'Invalid coordinates. Must be [longitude, latitude]');
    }

    const profile = await UserProfile.findOneAndUpdate(
      { user: req.user?.userId },
      {
        $set: {
          location: { type: 'Point', coordinates },
          locality,
          city,
        },
      },
      { new: true, runValidators: true }
    );

    return sendSuccess(res, 200, 'Location updated successfully', profile);
  } catch (error) {
    next(error);
  }
};

export const getUserActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.params.userId;

    const organized = await Activity.find({ organizer: userId }).sort({ date: -1 });
    await syncActivitiesParticipants(organized);

    const participations = await ActivityParticipant.find({
      user: userId,
      status: { $in: ['interested', 'pending', 'accepted', 'completed'] },
    })
      .select('activity status')
      .lean();

    const statusByActivity = new Map(
      participations.map((participation) => [participation.activity.toString(), participation.status])
    );

    const joinedActivities = await Activity.find({
      _id: { $in: participations.map((participation) => participation.activity) },
      organizer: { $ne: userId },
    })
      .sort({ date: -1 })
      .lean();

    await syncActivitiesParticipants(joinedActivities);

    const joined = joinedActivities.map((activity) => ({
      ...activity,
      participationStatus: statusByActivity.get(activity._id.toString()) ?? null,
    }));

    return sendSuccess(res, 200, 'Activities retrieved successfully', { organized, joined });
  } catch (error) {
    next(error);
  }
};

export const getUserConnections = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const userId = req.params.userId;

    const connections = await Connection.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: 'accepted',
    })
      .sort({ createdAt: -1 })
      .lean();

    const otherIds = connections.map((connection) =>
      connection.requester.toString() === userId
        ? connection.recipient.toString()
        : connection.requester.toString()
    );

    const profiles = await UserProfile.find({ user: { $in: otherIds } })
      .select('user profilePhoto city')
      .lean();
    const photoByUser = new Map(
      profiles.map((profile) => [profile.user.toString(), profile.profilePhoto])
    );

    const people = await User.find({ _id: { $in: otherIds } })
      .select('fullName username')
      .lean();

    const userById = new Map(people.map((person) => [person._id.toString(), person]));

    const result = connections.map((connection) => {
      const otherId =
        connection.requester.toString() === userId
          ? connection.recipient.toString()
          : connection.requester.toString();

      return {
        _id: connection._id,
        user: userById.get(otherId) ?? null,
        profilePhoto: photoByUser.get(otherId),
        connectedAt: connection.createdAt,
      };
    }).filter((connection) => connection.user !== null);

    return sendSuccess(res, 200, 'Connections retrieved successfully', result);
  } catch (error) {
    next(error);
  }
};

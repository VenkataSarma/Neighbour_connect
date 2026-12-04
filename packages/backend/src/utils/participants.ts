import Activity from '../models/Activity';
import ActivityParticipant from '../models/ActivityParticipant';

/** Only these states occupy a seat in the activity. */
const COUNTED_STATUSES = ['accepted', 'pending', 'completed'];

export const organizerIdOf = (activity: any): string =>
  (activity.organizer?._id ?? activity.organizer).toString();

/**
 * Keep the organizer in the participant list and make the stored count match
 * the real participant records. Older/seeded activities had a display count
 * but no organizer record, so they are normalised to 1 when they are read.
 */
export const syncActivityParticipants = async (activity: any): Promise<void> => {
  if (!activity?._id) return;

  const activityId = activity._id.toString();
  const organizerId = organizerIdOf(activity);

  const organizerRecord = await ActivityParticipant.findOne({
    activity: activityId,
    user: organizerId,
  })
    .select('_id status')
    .lean();

  if (!organizerRecord) {
    try {
      await ActivityParticipant.create({
        activity: activityId,
        user: organizerId,
        status: 'accepted',
        respondedAt: new Date(),
      });
    } catch (error: any) {
      // Another concurrent read may have inserted it first; that is fine.
      if (error?.code !== 11000) throw error;
    }
  } else if (organizerRecord.status !== 'accepted') {
    await ActivityParticipant.updateOne(
      { _id: organizerRecord._id },
      { $set: { status: 'accepted', respondedAt: new Date() } }
    );
  }

  const records = await ActivityParticipant.find({
    activity: activityId,
    status: { $in: COUNTED_STATUSES },
  })
    .select('user')
    .lean();

  // The organizer is mandatory, so the count can never drop below 1.
  const realCount = Math.max(1, new Set(records.map((record) => record.user.toString())).size);
  const statusUpdate: { currentParticipants: number; status?: string } = {
    currentParticipants: realCount,
  };
  if (activity.status === 'full' && realCount < activity.maxParticipants) {
    statusUpdate.status = 'open';
  }

  if (
    activity.currentParticipants !== realCount ||
    (statusUpdate.status && activity.status !== statusUpdate.status)
  ) {
    await Activity.updateOne({ _id: activityId }, { $set: statusUpdate });
    activity.currentParticipants = realCount;
    if (statusUpdate.status) activity.status = statusUpdate.status;
  }
};

/** Normalise a list of activities in parallel. */
export const syncActivitiesParticipants = async (activities: any[]): Promise<void> => {
  await Promise.all(activities.map((activity) => syncActivityParticipants(activity)));
};

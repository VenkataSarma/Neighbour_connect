import { Response, NextFunction } from 'express';
import Report from '../models/Report';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { recordAudit } from '../utils/audit';
import { getPagination, getPaginationMeta } from '../utils/pagination';

export const reportUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const reporterId = req.user?.userId;
    const { userId, reason, description } = req.body;

    if (reporterId === userId) {
      return sendError(res, 400, 'Cannot report yourself');
    }

    const report = await Report.create({
      reporter: reporterId,
      reportedUser: userId,
      reason,
      description,
      status: 'pending',
    });

    return sendSuccess(res, 201, 'User reported successfully', report);
  } catch (error) {
    next(error);
  }
};

export const reportActivity = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const reporterId = req.user?.userId;
    const { activityId, reason, description } = req.body;

    const report = await Report.create({
      reporter: reporterId,
      reportedActivity: activityId,
      reason,
      description,
      status: 'pending',
    });

    return sendSuccess(res, 201, 'Activity reported successfully', report);
  } catch (error) {
    next(error);
  }
};

export const getReports = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { status, type } = req.query;
    const { page, limit, skip } = getPagination(req.query);

    const filter: any = {};
    if (status) filter.status = status;

    if (type === 'user') {
      filter.reportedUser = { $exists: true };
    } else if (type === 'activity') {
      filter.reportedActivity = { $exists: true };
    }

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .populate('reporter', 'fullName username')
        .populate('reportedUser', 'fullName username')
        .populate('reportedActivity', 'title')
        .populate('resolvedBy', 'fullName username')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Report.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      200,
      'Reports retrieved successfully',
      reports,
      getPaginationMeta(total, page, limit)
    );
  } catch (error) {
    next(error);
  }
};

export const resolveReport = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const reportId = req.params.id;
    const { status, resolution } = req.body;

    if (!['reviewed', 'resolved', 'dismissed'].includes(status)) {
      return sendError(res, 400, 'Invalid status');
    }

    const report = await Report.findByIdAndUpdate(
      reportId,
      {
        $set: {
          status,
          resolution,
          resolvedBy: req.user?.userId,
        },
      },
      { new: true }
    )
      .populate('reporter', 'fullName username')
      .populate('reportedUser', 'fullName username')
      .populate('reportedActivity', 'title');

    if (!report) {
      return sendError(res, 404, 'Report not found');
    }

    await recordAudit(req, {
      action:
        status === 'resolved'
          ? 'report.resolve'
          : status === 'dismissed'
            ? 'report.dismiss'
            : 'report.review',
      targetType: 'report',
      targetId: reportId,
      targetLabel: report.reason,
      metadata: { status, resolution },
    });

    return sendSuccess(res, 200, 'Report resolved successfully', report);
  } catch (error) {
    next(error);
  }
};

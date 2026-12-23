import { Response, NextFunction } from 'express';
import ContactMessage from '../models/ContactMessage';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { sendContactNotificationEmail } from '../utils/email';
import { recordAudit } from '../utils/audit';
import { getPagination, getPaginationMeta } from '../utils/pagination';

/** Public endpoint used by the Contact page on both web and mobile. */
export const submitContactMessage = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { name, email, description } = _req.body;

    const message = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      description: description.trim(),
      status: 'pending',
    });

    // Email delivery degrades gracefully when SMTP is not configured, so the
    // form still succeeds and the message stays available in the admin panel.
    await sendContactNotificationEmail(message.name, message.email, message.description);

    return sendSuccess(
      res,
      201,
      'Your message has been sent. We will get back to you soon.',
      { id: message._id }
    );
  } catch (error) {
    next(error);
  }
};

/** Admin panel: list contact submissions with status filter and search. */
export const listContactMessages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    if (search) {
      const term = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: term, $options: 'i' } },
        { email: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
      ];
    }

    const [messages, total] = await Promise.all([
      ContactMessage.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('resolvedBy', 'fullName username email'),
      ContactMessage.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      200,
      'Contact messages retrieved successfully',
      messages,
      getPaginationMeta(total, page, limit)
    );
  } catch (error) {
    next(error);
  }
};

export const updateContactMessageStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { id } = req.params;
    const { status, resolution } = req.body;

    if (!['reviewed', 'resolved', 'dismissed'].includes(status)) {
      return sendError(res, 400, 'Invalid status');
    }

    const message = await ContactMessage.findByIdAndUpdate(
      id,
      {
        $set: {
          status,
          resolution,
          resolvedBy: req.user?.userId,
        },
      },
      { new: true }
    ).populate('resolvedBy', 'fullName username email');

    if (!message) {
      return sendError(res, 404, 'Contact message not found');
    }

    await recordAudit(req, {
      action:
        status === 'resolved'
          ? 'contact.resolve'
          : status === 'dismissed'
            ? 'contact.dismiss'
            : 'contact.review',
      targetType: 'contact_message',
      targetId: id,
      targetLabel: message.email,
      metadata: { status, resolution },
    });

    return sendSuccess(res, 200, 'Contact message updated successfully', message);
  } catch (error) {
    next(error);
  }
};

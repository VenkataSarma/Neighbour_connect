import AuditLog, { AuditTargetType } from '../models/AuditLog';
import { AuthRequest } from '../middleware/auth';

interface AuditEntry {
  action: string;
  targetType: AuditTargetType;
  targetId?: string;
  targetLabel?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Record an administrative action.
 *
 * Logging must never break the action itself: if writing the audit entry fails
 * we swallow the error (after surfacing it in server logs) so a database hiccup
 * cannot turn a successful moderation action into a 500 for the admin.
 */
export const recordAudit = async (
  req: AuthRequest,
  entry: AuditEntry
): Promise<void> => {
  try {
    if (!req.user?.userId) return;

    await AuditLog.create({
      actor: req.user.userId,
      actorEmail: req.user.email,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      targetLabel: entry.targetLabel,
      metadata: entry.metadata,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
};

import mongoose, { Document, Schema } from 'mongoose';

export type AuditTargetType =
  | 'user'
  | 'activity'
  | 'category'
  | 'report'
  | 'contact_message'
  | 'system';

/**
 * An immutable record of an administrative action.
 *
 * We store a snapshot of the actor's email and a human-readable target label so
 * the history stays meaningful even if the account or target is later renamed or
 * deleted. This is an accountability trail, not authorization data.
 */
export interface IAuditLog extends Document {
  actor: mongoose.Types.ObjectId;
  actorEmail?: string;
  action: string;
  targetType: AuditTargetType;
  targetId?: string;
  targetLabel?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    actorEmail: {
      type: String,
      maxlength: 254,
    },
    action: {
      type: String,
      required: true,
      index: true,
      maxlength: 64,
    },
    targetType: {
      type: String,
      enum: ['user', 'activity', 'category', 'report', 'system'],
      required: true,
      index: true,
    },
    targetId: {
      type: String,
      maxlength: 64,
    },
    targetLabel: {
      type: String,
      maxlength: 300,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
    ip: {
      type: String,
      maxlength: 64,
    },
    userAgent: {
      type: String,
      maxlength: 512,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// The admin UI lists newest-first and filters by action/target.
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);

export default AuditLog;

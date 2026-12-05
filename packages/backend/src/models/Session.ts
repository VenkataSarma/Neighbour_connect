import mongoose, { Document, Schema } from 'mongoose';

/**
 * A single login session / refresh-token family.
 *
 * We never store the raw refresh token. Only its SHA-256 hash is persisted, so
 * a database leak cannot be replayed against the API. Every successful refresh
 * rotates the hash in place (see `refreshToken` in the auth controller).
 */
export interface ISession extends Document {
  user: mongoose.Types.ObjectId;
  tokenHash: string;
  userAgent?: string;
  ip?: string;
  lastUsedAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    userAgent: {
      type: String,
      maxlength: 512,
    },
    ip: {
      type: String,
      maxlength: 64,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// MongoDB removes expired sessions automatically.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model<ISession>('Session', sessionSchema);

export default Session;

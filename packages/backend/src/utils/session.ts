import crypto from 'crypto';
import type { Types } from 'mongoose';
import Session from '../models/Session';

/** Refresh tokens and sessions live for 30 days by default. */
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Keep the number of simultaneous devices bounded per account. */
export const MAX_SESSIONS_PER_USER = 10;

/** Hash a token before it touches the database. */
export const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');

export const getRefreshTokenExpiry = (): Date => new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

interface CreateSessionInput {
  userId: Types.ObjectId | string;
  refreshToken: string;
  userAgent?: string;
  ip?: string;
}

/**
 * Persist a new session for a freshly issued refresh token and evict the
 * oldest sessions once the per-user limit is exceeded.
 */
export const createSession = async ({
  userId,
  refreshToken,
  userAgent,
  ip,
}: CreateSessionInput): Promise<void> => {
  await Session.create({
    user: userId,
    tokenHash: hashToken(refreshToken),
    userAgent,
    ip,
    lastUsedAt: new Date(),
    expiresAt: getRefreshTokenExpiry(),
  });

  const sessions = await Session.find({ user: userId })
    .sort({ createdAt: -1 })
    .select('_id');

  if (sessions.length > MAX_SESSIONS_PER_USER) {
    const stale = sessions.slice(MAX_SESSIONS_PER_USER).map((session) => session._id);
    await Session.deleteMany({ _id: { $in: stale } });
  }
};

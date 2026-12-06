import crypto from 'crypto';
import Session from '../../models/Session';
import {
  MAX_SESSIONS_PER_USER,
  REFRESH_TOKEN_TTL_MS,
  createSession,
  getRefreshTokenExpiry,
  hashToken,
} from '../session';

jest.mock('../../models/Session', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    find: jest.fn(),
    deleteMany: jest.fn(),
  },
}));

const create = Session.create as unknown as jest.Mock;
const find = Session.find as unknown as jest.Mock;
const deleteMany = Session.deleteMany as unknown as jest.Mock;

const primeSessions = (count: number) => {
  const sessions = Array.from({ length: count }, (_, index) => ({ _id: `s${index}` }));
  const chain = {
    sort: jest.fn().mockReturnThis(),
    select: jest.fn().mockResolvedValue(sessions),
  };
  find.mockReturnValue(chain);
  return sessions;
};

describe('session helpers', () => {
  beforeEach(() => {
    create.mockResolvedValue({});
    deleteMany.mockResolvedValue({});
  });

  it('hashes tokens deterministically with SHA-256', () => {
    const expected = crypto.createHash('sha256').update('raw-token').digest('hex');

    expect(hashToken('raw-token')).toBe(expected);
    expect(hashToken('raw-token')).toBe(hashToken('raw-token'));
    expect(hashToken('other')).not.toBe(expected);
  });

  it('returns a refresh expiry about 30 days out', () => {
    const before = Date.now();
    const expiry = getRefreshTokenExpiry();

    expect(REFRESH_TOKEN_TTL_MS).toBe(30 * 24 * 60 * 60 * 1000);
    expect(expiry.getTime()).toBeGreaterThanOrEqual(before + REFRESH_TOKEN_TTL_MS);
  });

  describe('createSession', () => {
    it('stores only the hashed refresh token', async () => {
      primeSessions(1);

      await createSession({ userId: 'u1', refreshToken: 'raw-refresh', ip: '1.2.3.4' });

      const stored = create.mock.calls[0][0];
      expect(stored.tokenHash).toBe(hashToken('raw-refresh'));
      expect(stored.tokenHash).not.toBe('raw-refresh');
      expect(stored.user).toBe('u1');
      expect(stored.ip).toBe('1.2.3.4');
      expect(deleteMany).not.toHaveBeenCalled();
    });

    it('evicts the oldest sessions beyond the per-user cap', async () => {
      const sessions = primeSessions(MAX_SESSIONS_PER_USER + 2);

      await createSession({ userId: 'u1', refreshToken: 'raw-refresh' });

      expect(deleteMany).toHaveBeenCalledWith({
        _id: { $in: sessions.slice(MAX_SESSIONS_PER_USER).map((session) => session._id) },
      });
    });
  });
});

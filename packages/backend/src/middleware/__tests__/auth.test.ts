import type { NextFunction } from 'express';
import User from '../../models/User';
import { verifyAccessToken } from '../../utils/jwt';
import { optionalAuth, protect, requireVerifiedEmail, restrictTo, type AuthRequest } from '../auth';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';

jest.mock('../../models/User', () => ({
  __esModule: true,
  default: { findById: jest.fn(), updateOne: jest.fn() },
}));

jest.mock('../../utils/jwt', () => ({
  __esModule: true,
  verifyAccessToken: jest.fn(),
}));

const findById = User.findById as unknown as jest.Mock;
const updateOne = User.updateOne as unknown as jest.Mock;
const verify = verifyAccessToken as unknown as jest.Mock;

const user = (overrides: Record<string, unknown> = {}) => ({
  _id: '507f1f77bcf86cd799439011',
  role: 'user',
  email: 'someone@example.test',
  isActive: true,
  isSuspended: false,
  isEmailVerified: true,
  lastSeen: new Date(),
  ...overrides,
});

const request = (authorization?: string) => {
  const req = mockRequest(
    authorization ? { headers: { authorization } } : {}
  ) as AuthRequest;
  return req;
};

describe('protect', () => {
  beforeEach(() => {
    verify.mockReturnValue({ userId: '507f1f77bcf86cd799439011', role: 'user' });
    findById.mockResolvedValue(user());
    updateOne.mockResolvedValue({});
  });

  it('rejects a request without a bearer token', async () => {
    const res = mockResponse();
    const next = mockNext();

    await protect(request(), res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects an invalid token', async () => {
    verify.mockImplementation(() => {
      throw new Error('Invalid or malformed access token');
    });
    const res = mockResponse();
    const next = mockNext();

    await protect(request('Bearer nope'), res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/invalid authentication token/i) })
    );
    expect(findById).not.toHaveBeenCalled();
  });

  it('maps an expired token to an explicit session-expired message', async () => {
    verify.mockImplementation(() => {
      throw new Error('Access token expired');
    });
    const res = mockResponse();

    await protect(request('Bearer old'), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/session has expired/i) })
    );
  });

  it('rejects a token whose user no longer exists', async () => {
    findById.mockResolvedValue(null);
    const res = mockResponse();

    await protect(request('Bearer token'), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/no longer exists/i) })
    );
  });

  it('rejects a deactivated account', async () => {
    findById.mockResolvedValue(user({ isActive: false }));
    const res = mockResponse();

    await protect(request('Bearer token'), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/deactivated/i) })
    );
  });

  it('rejects a suspended account with the stored reason', async () => {
    findById.mockResolvedValue(
      user({ isSuspended: true, suspendedReason: 'Harassment' })
    );
    const res = mockResponse();

    await protect(request('Bearer token'), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Harassment') })
    );
  });

  it('attaches the database role rather than the token role', async () => {
    verify.mockReturnValue({ userId: '507f1f77bcf86cd799439011', role: 'user' });
    findById.mockResolvedValue(user({ role: 'admin' }));
    const req = request('Bearer token');
    const next = mockNext();

    await protect(req, mockResponse(), next);

    expect(req.user).toEqual({
      userId: '507f1f77bcf86cd799439011',
      role: 'admin',
      email: 'someone@example.test',
      isEmailVerified: true,
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('throttles the lastSeen write', async () => {
    findById.mockResolvedValue(user({ lastSeen: new Date(Date.now() - 10 * 60 * 1000) }));

    await protect(request('Bearer token'), mockResponse(), mockNext());

    expect(updateOne).toHaveBeenCalledTimes(1);
  });

  it('skips the lastSeen write when the user was seen recently', async () => {
    await protect(request('Bearer token'), mockResponse(), mockNext());

    expect(updateOne).not.toHaveBeenCalled();
  });
});

describe('optionalAuth', () => {
  it('attaches a valid user', async () => {
    verify.mockReturnValue({ userId: '507f1f77bcf86cd799439011', role: 'user' });
    findById.mockResolvedValue(user());
    const req = request('Bearer token');

    await optionalAuth(req, mockResponse(), mockNext());

    expect(req.user?.userId).toBe('507f1f77bcf86cd799439011');
  });

  it('continues anonymously when there is no token', async () => {
    const req = request();
    const next = mockNext();

    await optionalAuth(req, mockResponse(), next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('swallows an invalid token and continues anonymously', async () => {
    verify.mockImplementation(() => {
      throw new Error('Invalid or expired access token');
    });
    const req = request('Bearer nope');
    const next = mockNext();

    await optionalAuth(req, mockResponse(), next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('ignores a suspended user', async () => {
    verify.mockReturnValue({ userId: '507f1f77bcf86cd799439011', role: 'user' });
    findById.mockResolvedValue(user({ isSuspended: true }));
    const req = request('Bearer token');

    await optionalAuth(req, mockResponse(), mockNext());

    expect(req.user).toBeUndefined();
  });
});

describe('requireVerifiedEmail', () => {
  const run = (user?: { userId: string; role: string; isEmailVerified?: boolean }) => {
    const req = mockRequest(user ? { user } : {}) as AuthRequest;
    const res = mockResponse();
    const next = mockNext();
    (requireVerifiedEmail as (r: AuthRequest, s: typeof res, n: NextFunction) => void)(
      req,
      res,
      next
    );
    return { res, next };
  };

  it('rejects unauthenticated requests', () => {
    const { res, next } = run();

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('blocks an unverified user with a machine-readable code', () => {
    const { res, next } = run({ userId: 'u1', role: 'user', isEmailVerified: false });

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        errors: expect.arrayContaining([
          expect.objectContaining({ code: 'EMAIL_NOT_VERIFIED' }),
        ]),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('blocks a legacy account with no verification flag', () => {
    const { res, next } = run({ userId: 'u1', role: 'user' });

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows a verified user through', () => {
    const { res, next } = run({ userId: 'u1', role: 'user', isEmailVerified: true });

    expect(res.status).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('restrictTo', () => {
  const run = (roles: string[], role?: string) => {
    const req = mockRequest(role ? { user: { userId: 'u1', role } } : {}) as AuthRequest;
    const res = mockResponse();
    const next = mockNext();
    (restrictTo(...roles) as (r: AuthRequest, s: typeof res, n: NextFunction) => void)(
      req,
      res,
      next
    );
    return { res, next };
  };

  it('rejects unauthenticated requests', () => {
    const { res, next } = run(['admin']);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a role that is not allowed', () => {
    const { res, next } = run(['admin'], 'user');

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows an accepted role', () => {
    const { next } = run(['admin'], 'admin');

    expect(next).toHaveBeenCalledTimes(1);
  });
});

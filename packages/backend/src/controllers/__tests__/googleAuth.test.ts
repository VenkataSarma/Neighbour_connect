import { googleAuth } from '../auth.controller';
import { createSession } from '../../utils/session';
import User from '../../models/User';
import UserProfile from '../../models/UserProfile';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';

const mockVerifyIdToken = jest.fn();

jest.mock('google-auth-library', () => ({
  __esModule: true,
  OAuth2Client: jest.fn().mockImplementation(() => ({
    verifyIdToken: mockVerifyIdToken,
  })),
}));

jest.mock('../../models/User', () => ({
  __esModule: true,
  default: {
    findByEmail: jest.fn(),
    create: jest.fn(),
    exists: jest.fn(),
    updateOne: jest.fn(),
  },
}));

jest.mock('../../models/UserProfile', () => ({
  __esModule: true,
  default: {
    findOne: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock('../../utils/session', () => ({
  __esModule: true,
  createSession: jest.fn(),
}));

jest.mock('../../utils/jwt', () => ({
  __esModule: true,
  generateAccessToken: jest.fn(() => 'access-token'),
  generateRefreshToken: jest.fn(() => 'refresh-token'),
  verifyRefreshToken: jest.fn(),
}));

const findByEmail = User.findByEmail as unknown as jest.Mock;
const createUser = User.create as unknown as jest.Mock;
const userExists = User.exists as unknown as jest.Mock;
const updateUser = User.updateOne as unknown as jest.Mock;
const findProfile = UserProfile.findOne as unknown as jest.Mock;
const createProfile = UserProfile.create as unknown as jest.Mock;
const session = createSession as unknown as jest.Mock;

const request = (body: Record<string, unknown> = { idToken: 'google-id-token' }) =>
  mockRequest({ body, headers: { 'user-agent': 'jest' }, ip: '127.0.0.1' });

const existingUser = () => ({
  _id: { toString: () => 'user1' },
  email: 'user@example.com',
  fullName: 'Test User',
  username: 'testuser',
  role: 'user',
  isActive: true,
  isSuspended: false,
  isEmailVerified: true,
  preferences: { pushNotifications: true, emailDigests: false, theme: 'system' },
  save: jest.fn().mockResolvedValue(undefined),
});

const profile = () => ({ _id: 'profile1', city: 'Hyderabad', locality: '' });

describe('googleAuth', () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'user@example.com',
        email_verified: true,
        name: 'Test User',
      }),
    });
    updateUser.mockResolvedValue({});
    session.mockResolvedValue(undefined);
  });

  afterAll(() => {
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  });

  it('returns 503 when the server has no Google client ID', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    const res = mockResponse();

    await googleAuth(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(503);
    expect(mockVerifyIdToken).not.toHaveBeenCalled();
  });

  it('rejects a credential that Google cannot verify', async () => {
    mockVerifyIdToken.mockRejectedValue(new Error('invalid token'));
    const res = mockResponse();

    await googleAuth(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('logs an existing user in and returns the standard token payload', async () => {
    findByEmail.mockResolvedValue(existingUser());
    findProfile.mockResolvedValue(profile());
    const res = mockResponse();

    await googleAuth(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
          user: expect.objectContaining({ email: 'user@example.com' }),
        }),
      })
    );
    expect(session).toHaveBeenCalledTimes(1);
    expect(createUser).not.toHaveBeenCalled();
  });

  it('creates a verified account plus profile for a new Google user', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'new@example.com',
        email_verified: true,
        name: 'New User',
      }),
    });
    findByEmail.mockResolvedValue(null);
    userExists.mockResolvedValue(null);
    createUser.mockResolvedValue({
      _id: { toString: () => 'user2' },
      email: 'new@example.com',
      fullName: 'New User',
      username: 'new',
      role: 'user',
      isEmailVerified: true,
      preferences: { pushNotifications: true, emailDigests: false, theme: 'system' },
    });
    findProfile.mockResolvedValue(null);
    createProfile.mockResolvedValue(profile());
    const res = mockResponse();

    await googleAuth(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(201);
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'new@example.com',
        isEmailVerified: true,
      })
    );
    expect(createProfile).toHaveBeenCalledTimes(1);
    expect(session).toHaveBeenCalledTimes(1);
  });

  it('refuses to sign in a suspended account', async () => {
    findByEmail.mockResolvedValue({ ...existingUser(), isSuspended: true, suspendedReason: 'Spam' });
    findProfile.mockResolvedValue(profile());
    const res = mockResponse();

    await googleAuth(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(session).not.toHaveBeenCalled();
  });

  it('rejects an unverified Google email', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ email: 'user@example.com', email_verified: false }),
    });
    const res = mockResponse();

    await googleAuth(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(findByEmail).not.toHaveBeenCalled();
  });
});

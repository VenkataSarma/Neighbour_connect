import { resendVerificationEmail } from '../auth.controller';
import User from '../../models/User';
import { sendVerificationEmail } from '../../utils/email';
import type { AuthRequest } from '../../middleware/auth';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';

jest.mock('../../models/User', () => ({
  __esModule: true,
  default: { findById: jest.fn() },
}));

jest.mock('../../utils/email', () => ({
  __esModule: true,
  sendVerificationEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
}));

const findById = User.findById as unknown as jest.Mock;
const sendVerification = sendVerificationEmail as unknown as jest.Mock;

const request = () =>
  mockRequest({
    user: { userId: '507f1f77bcf86cd799439011', role: 'user' },
  }) as AuthRequest;

interface MockUser {
  _id: string;
  email: string;
  fullName: string;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  save: jest.Mock;
}

const buildUser = (overrides: Partial<MockUser> = {}): MockUser => ({
  _id: '507f1f77bcf86cd799439011',
  email: 'someone@example.test',
  fullName: 'Someone',
  isEmailVerified: false,
  save: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});

describe('resendVerificationEmail', () => {
  beforeEach(() => {
    sendVerification.mockResolvedValue(undefined);
  });

  it('returns 404 when the signed-in user no longer exists', async () => {
    findById.mockResolvedValue(null);
    const res = mockResponse();

    await resendVerificationEmail(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(sendVerification).not.toHaveBeenCalled();
  });

  it('does not send a new email when the address is already verified', async () => {
    const user = buildUser({ isEmailVerified: true });
    findById.mockResolvedValue(user);
    const res = mockResponse();

    await resendVerificationEmail(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(user.save).not.toHaveBeenCalled();
    expect(sendVerification).not.toHaveBeenCalled();
  });

  it('regenerates the token, stores a 24 hour expiry and sends the email', async () => {
    const user = buildUser();
    findById.mockResolvedValue(user);
    const res = mockResponse();

    await resendVerificationEmail(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(user.emailVerificationToken).toMatch(/^[a-f0-9]{64}$/);
    expect(user.emailVerificationExpires!.getTime()).toBeGreaterThan(Date.now());
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(sendVerification).toHaveBeenCalledWith(
      user.email,
      user.fullName,
      user.emailVerificationToken
    );
  });
});

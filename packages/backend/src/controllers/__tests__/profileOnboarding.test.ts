import UserProfile from '../../models/UserProfile';
import { completeOnboarding } from '../profile.controller';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';

jest.mock('../../models/UserProfile', () => ({
  __esModule: true,
  default: { findOneAndUpdate: jest.fn() },
}));

const findOneAndUpdate = UserProfile.findOneAndUpdate as unknown as jest.Mock;

const request = () => mockRequest({ user: { userId: 'user1' } });

describe('completeOnboarding', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('marks the profile as onboarded', async () => {
    findOneAndUpdate.mockResolvedValue({ _id: 'profile1', onboardingCompleted: true });
    const res = mockResponse();

    await completeOnboarding(request(), res, mockNext());

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { user: 'user1' },
      { $set: { onboardingCompleted: true, onboardingStep: 10 } },
      { new: true, runValidators: true }
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('returns 404 when the signed-in user has no profile', async () => {
    findOneAndUpdate.mockResolvedValue(null);
    const res = mockResponse();

    await completeOnboarding(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

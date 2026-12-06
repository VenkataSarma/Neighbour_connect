import mongoose from 'mongoose';
import User from '../../models/User';
import Session from '../../models/Session';
import { recordAudit } from '../../utils/audit';
import { updateUserRole, updateUserStatus } from '../admin.controller';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';
import type { AuthRequest } from '../../middleware/auth';

jest.mock('../../models/User', () => ({
  __esModule: true,
  default: { findById: jest.fn(), countDocuments: jest.fn(), find: jest.fn() },
}));
jest.mock('../../models/Activity', () => ({
  __esModule: true,
  default: {
    findById: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    aggregate: jest.fn(),
  },
}));
jest.mock('../../models/ActivityParticipant', () => ({
  __esModule: true,
  default: { find: jest.fn() },
}));
jest.mock('../../models/Report', () => ({
  __esModule: true,
  default: { countDocuments: jest.fn() },
}));
jest.mock('../../models/Category', () => ({
  __esModule: true,
  default: { find: jest.fn() },
}));
jest.mock('../../models/Session', () => ({
  __esModule: true,
  default: { deleteMany: jest.fn() },
}));
jest.mock('../../models/Notification', () => ({
  __esModule: true,
  default: { insertMany: jest.fn() },
}));
jest.mock('../../models/AuditLog', () => ({
  __esModule: true,
  default: { find: jest.fn(), countDocuments: jest.fn() },
}));
jest.mock('../../utils/audit', () => ({
  __esModule: true,
  recordAudit: jest.fn().mockResolvedValue(undefined),
}));

const findById = User.findById as unknown as jest.Mock;
const countUsers = User.countDocuments as unknown as jest.Mock;
const deleteSessions = Session.deleteMany as unknown as jest.Mock;
const audit = recordAudit as unknown as jest.Mock;

const ADMIN_ID = new mongoose.Types.ObjectId().toString();

const targetUser = (overrides: Record<string, unknown> = {}) => ({
  _id: new mongoose.Types.ObjectId().toString(),
  role: 'user',
  email: 'target@example.test',
  isSuspended: false,
  suspendedReason: undefined,
  save: jest.fn().mockResolvedValue({}),
  ...overrides,
});

const adminRequest = (body: Record<string, unknown> = {}, id?: string) =>
  mockRequest({
    user: { userId: ADMIN_ID, role: 'admin', email: 'admin@example.test' },
    params: { id: id ?? new mongoose.Types.ObjectId().toString() },
    body,
  }) as AuthRequest;

beforeEach(() => {
  countUsers.mockResolvedValue(1);
  deleteSessions.mockResolvedValue({});
});

describe('updateUserStatus guard rails', () => {
  it('rejects a malformed user id', async () => {
    const res = mockResponse();

    await updateUserStatus(adminRequest({ isSuspended: true }, 'not-an-id'), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(findById).not.toHaveBeenCalled();
  });

  it('refuses to let an admin change their own status', async () => {
    const res = mockResponse();

    await updateUserStatus(adminRequest({ isSuspended: true }, ADMIN_ID), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/your own account status/i) })
    );
    expect(findById).not.toHaveBeenCalled();
  });

  it('requires isSuspended to be a boolean', async () => {
    const res = mockResponse();

    await updateUserStatus(adminRequest({ isSuspended: 'yes' }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 404 for an unknown user', async () => {
    findById.mockResolvedValue(null);
    const res = mockResponse();

    await updateUserStatus(adminRequest({ isSuspended: true }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('prevents suspending the last active admin', async () => {
    findById.mockResolvedValue(targetUser({ role: 'admin' }));
    countUsers.mockResolvedValue(0);
    const res = mockResponse();

    await updateUserStatus(adminRequest({ isSuspended: true }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/last active admin/i) })
    );
    expect(deleteSessions).not.toHaveBeenCalled();
  });

  it('suspends a user, revokes sessions and audits the action', async () => {
    const user = targetUser();
    findById.mockResolvedValue(user);
    const res = mockResponse();

    await updateUserStatus(
      adminRequest({ isSuspended: true, reason: 'Spam' }),
      res,
      mockNext()
    );

    expect(user.isSuspended).toBe(true);
    expect(user.suspendedReason).toBe('Spam');
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(deleteSessions).toHaveBeenCalledWith({ user: user._id });
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ action: 'user.suspend', targetType: 'user' })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('reinstates a user without revoking sessions', async () => {
    const user = targetUser({ isSuspended: true, suspendedReason: 'Spam' });
    findById.mockResolvedValue(user);
    const res = mockResponse();

    await updateUserStatus(adminRequest({ isSuspended: false }), res, mockNext());

    expect(user.isSuspended).toBe(false);
    expect(deleteSessions).not.toHaveBeenCalled();
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ action: 'user.reinstate' })
    );
  });
});

describe('updateUserRole guard rails', () => {
  it('rejects an invalid role', async () => {
    const res = mockResponse();

    await updateUserRole(adminRequest({ role: 'superadmin' }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('refuses to let an admin change their own role', async () => {
    const res = mockResponse();

    await updateUserRole(adminRequest({ role: 'user' }, ADMIN_ID), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/your own role/i) })
    );
  });

  it('returns 404 for an unknown user', async () => {
    findById.mockResolvedValue(null);
    const res = mockResponse();

    await updateUserRole(adminRequest({ role: 'admin' }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('prevents demoting the last active admin', async () => {
    findById.mockResolvedValue(targetUser({ role: 'admin' }));
    countUsers.mockResolvedValue(0);
    const res = mockResponse();

    await updateUserRole(adminRequest({ role: 'user' }), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/last active admin/i) })
    );
    expect(deleteSessions).not.toHaveBeenCalled();
  });

  it('promotes a user, forces re-login and audits the change', async () => {
    const user = targetUser({ role: 'user' });
    findById.mockResolvedValue(user);
    const res = mockResponse();

    await updateUserRole(adminRequest({ role: 'admin' }), res, mockNext());

    expect(user.role).toBe('admin');
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(deleteSessions).toHaveBeenCalledWith({ user: user._id });
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: 'user.role_change',
        metadata: { from: 'user', to: 'admin' },
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('allows demoting an admin when another active admin remains', async () => {
    const user = targetUser({ role: 'admin' });
    findById.mockResolvedValue(user);
    countUsers.mockResolvedValue(1);
    const res = mockResponse();

    await updateUserRole(adminRequest({ role: 'user' }), res, mockNext());

    expect(user.role).toBe('user');
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

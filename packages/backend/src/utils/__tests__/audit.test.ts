import AuditLog from '../../models/AuditLog';
import { recordAudit } from '../audit';
import type { AuthRequest } from '../../middleware/auth';

jest.mock('../../models/AuditLog', () => ({
  __esModule: true,
  default: { create: jest.fn() },
}));

const create = AuditLog.create as unknown as jest.Mock;

const adminRequest = () =>
  ({
    user: { userId: '507f1f77bcf86cd799439011', role: 'admin', email: 'admin@example.test' },
    ip: '127.0.0.1',
    headers: { 'user-agent': 'jest' },
  }) as unknown as AuthRequest;

describe('recordAudit', () => {
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    create.mockResolvedValue({});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it('does nothing when the request has no authenticated user', async () => {
    await recordAudit({ headers: {} } as AuthRequest, {
      action: 'user.suspend',
      targetType: 'user',
    });

    expect(create).not.toHaveBeenCalled();
  });

  it('persists a snapshot of the actor and target', async () => {
    await recordAudit(adminRequest(), {
      action: 'user.suspend',
      targetType: 'user',
      targetId: 'abc',
      targetLabel: 'someone@example.test',
      metadata: { reason: 'spam' },
    });

    expect(create).toHaveBeenCalledWith({
      actor: '507f1f77bcf86cd799439011',
      actorEmail: 'admin@example.test',
      action: 'user.suspend',
      targetType: 'user',
      targetId: 'abc',
      targetLabel: 'someone@example.test',
      metadata: { reason: 'spam' },
      ip: '127.0.0.1',
      userAgent: 'jest',
    });
  });

  it('never throws when the audit write fails', async () => {
    create.mockRejectedValue(new Error('db down'));

    await expect(
      recordAudit(adminRequest(), { action: 'report.resolve', targetType: 'report' })
    ).resolves.toBeUndefined();

    expect(consoleSpy).toHaveBeenCalled();
  });
});

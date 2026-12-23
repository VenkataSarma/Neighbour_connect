import mongoose from 'mongoose';
import ContactMessage from '../../models/ContactMessage';
import { sendContactNotificationEmail } from '../../utils/email';
import { recordAudit } from '../../utils/audit';
import {
  submitContactMessage,
  listContactMessages,
  updateContactMessageStatus,
} from '../contact.controller';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';
import type { AuthRequest } from '../../middleware/auth';

jest.mock('../../models/ContactMessage', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    countDocuments: jest.fn(),
  },
}));
jest.mock('../../utils/email', () => ({
  __esModule: true,
  sendContactNotificationEmail: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../utils/audit', () => ({
  __esModule: true,
  recordAudit: jest.fn().mockResolvedValue(undefined),
}));

const create = ContactMessage.create as unknown as jest.Mock;
const find = ContactMessage.find as unknown as jest.Mock;
const countDocuments = ContactMessage.countDocuments as unknown as jest.Mock;
const findByIdAndUpdate = ContactMessage.findByIdAndUpdate as unknown as jest.Mock;
const notify = sendContactNotificationEmail as unknown as jest.Mock;
const audit = recordAudit as unknown as jest.Mock;

/** Chainable Mongoose query double supporting sort/skip/limit/populate. */
const queryResult = <T>(value: T) => {
  const query: any = {};
  ['sort', 'skip', 'limit', 'populate'].forEach((method) => {
    query[method] = jest.fn(() => query);
  });
  query.then = (resolve: (resolved: T) => unknown) => Promise.resolve(value).then(resolve);
  return query as typeof query & PromiseLike<T>;
};

const ADMIN_ID = new mongoose.Types.ObjectId().toString();
const MESSAGE_ID = new mongoose.Types.ObjectId().toString();

beforeEach(() => {
  jest.clearAllMocks();
  notify.mockResolvedValue(undefined);
  audit.mockResolvedValue(undefined);
});

describe('submitContactMessage', () => {
  it('stores the submission and emails the owner', async () => {
    const message = {
      _id: MESSAGE_ID,
      name: 'Asha Rao',
      email: 'asha@example.test',
      description: 'I would like to host a weekend walking group.',
    };
    create.mockResolvedValue(message);
    const res = mockResponse();

    await submitContactMessage(
      mockRequest({
        body: {
          name: '  Asha Rao  ',
          email: '  ASHA@example.test ',
          description: '  I would like to host a weekend walking group.  ',
        },
      }) as AuthRequest,
      res,
      mockNext()
    );

    expect(create).toHaveBeenCalledWith({
      name: 'Asha Rao',
      email: 'asha@example.test',
      description: 'I would like to host a weekend walking group.',
      status: 'pending',
    });
    expect(notify).toHaveBeenCalledWith(
      'Asha Rao',
      'asha@example.test',
      'I would like to host a weekend walking group.'
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: { id: MESSAGE_ID } })
    );
  });

  it('forwards unexpected errors to the error handler', async () => {
    const failure = new Error('database unavailable');
    create.mockRejectedValue(failure);
    const next = mockNext();

    await submitContactMessage(
      mockRequest({
        body: { name: 'Asha', email: 'asha@example.test', description: 'Hello there' },
      }) as AuthRequest,
      mockResponse(),
      next
    );

    expect(next).toHaveBeenCalledWith(failure);
  });
});

describe('listContactMessages', () => {
  it('filters by status and returns pagination metadata', async () => {
    const rows = [{ _id: MESSAGE_ID, name: 'Asha', email: 'asha@example.test' }];
    find.mockReturnValue(queryResult(rows));
    countDocuments.mockResolvedValue(1);
    const res = mockResponse();

    await listContactMessages(
      mockRequest({ query: { status: 'pending', page: '1', limit: '10' } }) as AuthRequest,
      res,
      mockNext()
    );

    expect(find).toHaveBeenCalledWith({ status: 'pending' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: rows,
        meta: expect.objectContaining({ total: 1 }),
      })
    );
  });
});

describe('updateContactMessageStatus', () => {
  it('rejects invalid statuses', async () => {
    const res = mockResponse();

    await updateContactMessageStatus(
      mockRequest({ params: { id: MESSAGE_ID }, body: { status: 'unknown' } }) as AuthRequest,
      res,
      mockNext()
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('updates status and records an audit entry', async () => {
    const updated = { _id: MESSAGE_ID, status: 'resolved', email: 'asha@example.test' };
    findByIdAndUpdate.mockReturnValue(queryResult(updated));
    const res = mockResponse();

    await updateContactMessageStatus(
      mockRequest({
        user: { userId: ADMIN_ID, role: 'admin', email: 'admin@example.test' },
        params: { id: MESSAGE_ID },
        body: { status: 'resolved', resolution: 'Replied by email' },
      }) as AuthRequest,
      res,
      mockNext()
    );

    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      MESSAGE_ID,
      {
        $set: {
          status: 'resolved',
          resolution: 'Replied by email',
          resolvedBy: ADMIN_ID,
        },
      },
      { new: true }
    );
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ action: 'contact.resolve', targetType: 'contact_message' })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('returns 404 when the message does not exist', async () => {
    findByIdAndUpdate.mockReturnValue(queryResult(null));
    const res = mockResponse();

    await updateContactMessageStatus(
      mockRequest({
        user: { userId: ADMIN_ID, role: 'admin', email: 'admin@example.test' },
        params: { id: MESSAGE_ID },
        body: { status: 'reviewed' },
      }) as AuthRequest,
      res,
      mockNext()
    );

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

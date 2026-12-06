import Report from '../../models/Report';
import { recordAudit } from '../../utils/audit';
import { getReports, resolveReport } from '../report.controller';
import {
  mockNext,
  mockRequest,
  mockResponse,
  thenableQuery,
} from '../../test/testUtils';

jest.mock('../../models/Report', () => ({
  __esModule: true,
  default: {
    find: jest.fn(),
    countDocuments: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  },
}));

jest.mock('../../utils/audit', () => ({
  __esModule: true,
  recordAudit: jest.fn().mockResolvedValue(undefined),
}));

const find = Report.find as unknown as jest.Mock;
const countDocuments = Report.countDocuments as unknown as jest.Mock;
const findByIdAndUpdate = Report.findByIdAndUpdate as unknown as jest.Mock;
const audit = recordAudit as unknown as jest.Mock;

const request = (overrides: Record<string, unknown> = {}) =>
  mockRequest({
    user: { userId: 'admin1', role: 'admin' },
    ...overrides,
  });

describe('getReports', () => {
  it('returns a paginated result with meta', async () => {
    const reports = [{ _id: 'r1' }, { _id: 'r2' }];
    const chain: any = {};
    chain.populate = jest.fn(() => chain);
    chain.sort = jest.fn(() => chain);
    chain.skip = jest.fn(() => chain);
    chain.limit = jest.fn().mockResolvedValue(reports);
    find.mockReturnValue(chain);
    countDocuments.mockResolvedValue(25);
    const res = mockResponse();

    await getReports(
      request({ query: { page: '2', limit: '10', status: 'pending' } }),
      res,
      mockNext()
    );

    expect(find).toHaveBeenCalledWith({ status: 'pending' });
    expect(chain.skip).toHaveBeenCalledWith(10);
    expect(chain.limit).toHaveBeenCalledWith(10);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: reports,
        meta: {
          total: 25,
          page: 2,
          limit: 10,
          pages: 3,
          hasNext: true,
          hasPrev: true,
        },
      })
    );
  });

  it('filters by report type', async () => {
    const chain: any = {};
    chain.populate = jest.fn(() => chain);
    chain.sort = jest.fn(() => chain);
    chain.skip = jest.fn(() => chain);
    chain.limit = jest.fn().mockResolvedValue([]);
    find.mockReturnValue(chain);
    countDocuments.mockResolvedValue(0);

    await getReports(request({ query: { type: 'user' } }), mockResponse(), mockNext());

    expect(find).toHaveBeenCalledWith({ reportedUser: { $exists: true } });
  });
});

describe('resolveReport', () => {
  it('rejects an invalid resolution status', async () => {
    const res = mockResponse();

    await resolveReport(
      request({ params: { id: 'r1' }, body: { status: 'closed' } }),
      res,
      mockNext()
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('returns 404 when the report does not exist', async () => {
    findByIdAndUpdate.mockReturnValue(thenableQuery(null));
    const res = mockResponse();

    await resolveReport(
      request({ params: { id: 'r1' }, body: { status: 'resolved' } }),
      res,
      mockNext()
    );

    expect(res.status).toHaveBeenCalledWith(404);
    expect(audit).not.toHaveBeenCalled();
  });

  it('resolves a report and audits it', async () => {
    const report = { _id: 'r1', status: 'resolved', reason: 'abuse' };
    findByIdAndUpdate.mockReturnValue(thenableQuery(report));
    const res = mockResponse();

    await resolveReport(
      request({
        params: { id: 'r1' },
        body: { status: 'resolved', resolution: 'Handled' },
      }),
      res,
      mockNext()
    );

    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({
        $set: expect.objectContaining({
          status: 'resolved',
          resolution: 'Handled',
          resolvedBy: 'admin1',
        }),
      }),
      { new: true }
    );
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: 'report.resolve',
        targetType: 'report',
        targetId: 'r1',
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('maps dismissals to the dismiss audit action', async () => {
    findByIdAndUpdate.mockReturnValue(thenableQuery({ _id: 'r1', reason: 'spam' }));

    await resolveReport(
      request({ params: { id: 'r1' }, body: { status: 'dismissed' } }),
      mockResponse(),
      mockNext()
    );

    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ action: 'report.dismiss' })
    );
  });
});

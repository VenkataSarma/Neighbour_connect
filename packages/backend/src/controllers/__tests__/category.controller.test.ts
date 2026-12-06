import Category from '../../models/Category';
import Activity from '../../models/Activity';
import { recordAudit } from '../../utils/audit';
import { deleteCategory } from '../category.controller';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';

jest.mock('../../models/Category', () => ({
  __esModule: true,
  default: { findById: jest.fn() },
}));

jest.mock('../../models/Activity', () => ({
  __esModule: true,
  default: { countDocuments: jest.fn() },
}));

jest.mock('../../utils/audit', () => ({
  __esModule: true,
  recordAudit: jest.fn().mockResolvedValue(undefined),
}));

const findById = Category.findById as unknown as jest.Mock;
const countDocuments = Activity.countDocuments as unknown as jest.Mock;
const audit = recordAudit as unknown as jest.Mock;

const category = () => ({
  _id: 'cat1',
  name: 'Sports',
  slug: 'sports',
  deleteOne: jest.fn().mockResolvedValue({}),
});

const request = () =>
  mockRequest({ params: { id: 'cat1' }, user: { userId: 'admin1', role: 'admin' } });

describe('deleteCategory', () => {
  it('returns 404 when the category does not exist', async () => {
    findById.mockResolvedValue(null);
    const res = mockResponse();

    await deleteCategory(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(countDocuments).not.toHaveBeenCalled();
  });

  it('refuses to delete a category that still has activities', async () => {
    const cat = category();
    findById.mockResolvedValue(cat);
    countDocuments.mockResolvedValue(3);
    const res = mockResponse();

    await deleteCategory(request(), res, mockNext());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('3 activity') })
    );
    expect(cat.deleteOne).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });

  it('deletes an unused category and audits the action', async () => {
    const cat = category();
    findById.mockResolvedValue(cat);
    countDocuments.mockResolvedValue(0);
    const res = mockResponse();

    await deleteCategory(request(), res, mockNext());

    expect(cat.deleteOne).toHaveBeenCalledTimes(1);
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: 'category.delete',
        targetType: 'category',
        targetId: 'cat1',
        targetLabel: 'Sports',
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('forwards unexpected errors to the error handler', async () => {
    findById.mockRejectedValue(new Error('boom'));
    const next = mockNext();

    await deleteCategory(request(), mockResponse(), next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

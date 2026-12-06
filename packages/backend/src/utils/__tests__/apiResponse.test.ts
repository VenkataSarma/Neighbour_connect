import { AppError, sendError, sendSuccess } from '../apiResponse';
import { mockResponse } from '../../test/testUtils';

describe('sendSuccess', () => {
  it('wraps the payload with success and message', () => {
    const res = mockResponse();

    sendSuccess(res, 200, 'All good', { id: 'abc' });

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'All good',
      data: { id: 'abc' },
      meta: undefined,
    });
  });

  it('passes pagination meta through', () => {
    const res = mockResponse();
    const meta = { total: 2, page: 1, limit: 20, pages: 1, hasNext: false, hasPrev: false };

    sendSuccess(res, 201, 'Created', [], meta);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, meta })
    );
  });
});

describe('sendError', () => {
  it('wraps the error with success false', () => {
    const res = mockResponse();

    sendError(res, 400, 'Bad input', [{ field: 'email' }]);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Bad input',
      errors: [{ field: 'email' }],
    });
  });
});

describe('AppError', () => {
  it('captures status code and operational flag', () => {
    const error = new AppError('Nope', 403);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Nope');
    expect(error.statusCode).toBe(403);
    expect(error.isOperational).toBe(true);
  });
});

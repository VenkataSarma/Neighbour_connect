import type { NextFunction, Request, Response } from 'express';

export interface MockResponse extends Response {
  status: jest.Mock;
  json: jest.Mock;
}

/** Minimal Express response double that records status/json calls. */
export const mockResponse = (): MockResponse => {
  const res = {} as MockResponse;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

export const mockNext = (): jest.Mock => jest.fn();

/** Express request double with sane defaults; override any field per test. */
export const mockRequest = (overrides: Record<string, unknown> = {}): Request => {
  return {
    headers: {},
    params: {},
    query: {},
    body: {},
    ...overrides,
  } as unknown as Request;
};

/** Build a thenable that resolves to `value` but still supports `.populate()`. */
export const thenableQuery = <T>(value: T) => {
  const query: any = {
    populate: jest.fn(() => query),
    then: (resolve: (resolved: T) => unknown) => Promise.resolve(value).then(resolve),
  };
  return query as { populate: jest.Mock } & PromiseLike<T>;
};

import { getPagination, getPaginationMeta } from '../pagination';

describe('getPagination', () => {
  it('defaults to page 1, limit 20 and no skip', () => {
    expect(getPagination({})).toEqual({ page: 1, limit: 20, skip: 0 });
  });

  it('computes skip from page and limit', () => {
    expect(getPagination({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, skip: 20 });
  });

  it('clamps the page to at least 1', () => {
    expect(getPagination({ page: '0' }).page).toBe(1);
    expect(getPagination({ page: '-5' }).page).toBe(1);
  });

  it('clamps the limit between 1 and 100', () => {
    expect(getPagination({ limit: '0' }).limit).toBe(1);
    expect(getPagination({ limit: '500' }).limit).toBe(100);
  });
});

describe('getPaginationMeta', () => {
  it('reports no neighbours on a single page', () => {
    expect(getPaginationMeta(5, 1, 20)).toEqual({
      total: 5,
      page: 1,
      limit: 20,
      pages: 1,
      hasNext: false,
      hasPrev: false,
    });
  });

  it('reports next and previous on a middle page', () => {
    const meta = getPaginationMeta(25, 2, 10);

    expect(meta.pages).toBe(3);
    expect(meta.hasNext).toBe(true);
    expect(meta.hasPrev).toBe(true);
  });

  it('reports no next on the last page', () => {
    const meta = getPaginationMeta(25, 3, 10);

    expect(meta.hasNext).toBe(false);
    expect(meta.hasPrev).toBe(true);
  });

  it('handles an empty result set', () => {
    expect(getPaginationMeta(0, 1, 20)).toMatchObject({ pages: 0, hasNext: false, hasPrev: false });
  });
});

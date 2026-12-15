import { searchLocations } from '../geo.controller';
import { mockNext, mockRequest, mockResponse } from '../../test/testUtils';

const jsonResponse = (value: unknown) => ({
  ok: true,
  json: async () => value,
});

const callSearch = (query: Record<string, unknown>) => {
  const res = mockResponse();
  return searchLocations(
    mockRequest({ query }) as never,
    res as never,
    mockNext()
  ).then(() => res);
};

describe('searchLocations', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('returns several matches, drops duplicates and keeps the place type', async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      jsonResponse([
        {
          display_name: 'Banjara Hills, Hyderabad, Telangana, India',
          name: 'Banjara Hills',
          addresstype: 'suburb',
          lat: '17.4156',
          lon: '78.4346',
          address: { suburb: 'Banjara Hills', city: 'Hyderabad' },
        },
        // Same spot, slightly different coordinates: should be de-duplicated.
        {
          display_name: 'Banjara Hills, Hyderabad',
          name: 'Banjara Hills',
          addresstype: 'suburb',
          lat: '17.41561',
          lon: '78.43461',
          address: { suburb: 'Banjara Hills', city: 'Hyderabad' },
        },
        {
          display_name: 'Jubilee Hills, Hyderabad, Telangana, India',
          name: 'Jubilee Hills',
          addresstype: 'neighbourhood',
          lat: '17.4239',
          lon: '78.4071',
          address: { neighbourhood: 'Jubilee Hills', city: 'Hyderabad' },
        },
      ])
    );
    global.fetch = fetchMock as unknown as typeof fetch;

    const res = await callSearch({ q: 'Banjara Hills' });

    expect(res.status).toHaveBeenCalledWith(200);
    const payload = res.json.mock.calls[0][0];
    expect(payload.data).toHaveLength(2);
    expect(payload.data[0]).toMatchObject({
      name: 'Banjara Hills',
      type: 'suburb',
      city: 'Hyderabad',
      locality: 'Banjara Hills',
      coordinates: [78.4346, 17.4156],
    });
    expect(payload.data[1]).toMatchObject({ name: 'Jubilee Hills', type: 'neighbourhood' });
    // A few extra rows are requested so duplicates can be dropped safely.
    expect(String(fetchMock.mock.calls[0][0])).toContain('limit=12');
  }, 10000);

  it('caps the result count to the requested limit', async () => {
    const rows = Array.from({ length: 8 }, (_, index) => ({
      display_name: `Place ${index}, Hyderabad`,
      name: `Place ${index}`,
      addresstype: 'suburb',
      lat: String(17.4 + index / 100),
      lon: String(78.4 + index / 100),
      address: { suburb: `Place ${index}`, city: 'Hyderabad' },
    }));
    global.fetch = jest.fn().mockResolvedValue(jsonResponse(rows)) as unknown as typeof fetch;

    const res = await callSearch({ q: 'Place', limit: '3' });

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data).toHaveLength(3);
  }, 10000);

  it('returns an empty list when no places match', async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse([])) as unknown as typeof fetch;

    const res = await callSearch({ q: 'zzzz nowhere' });

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json.mock.calls[0][0].data).toEqual([]);
  }, 10000);

  it('rejects queries shorter than 2 characters', async () => {
    const res = await callSearch({ q: 'b' });

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

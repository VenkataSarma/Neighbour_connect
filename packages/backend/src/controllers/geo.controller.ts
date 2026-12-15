import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const USER_AGENT =
  process.env.NOMINATIM_USER_AGENT ||
  'Sahavaas/1.0 (location picker for neighbourhood activities)';

type CacheEntry = { expiresAt: number; value: any };
const cache = new Map<string, CacheEntry>();

// Nominatim asks for at most one request per second. Queue requests and reuse
// recent answers so typing a location never floods the public service.
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

const fetchFromNominatim = async (path: string): Promise<any> => {
  const url = `${NOMINATIM}${path}`;
  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const run = queue.then(async () => {
    const wait = Math.max(0, lastRequestAt + 1100 - Date.now());
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();

    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Location service returned ${response.status}`);
    }
    const value = await response.json();
    cache.set(url, { expiresAt: Date.now() + 60 * 60 * 1000, value });
    return value;
  });
  queue = run.catch(() => undefined);
  return run;
};

const placeName = (address: Record<string, any> = {}, fallback = '') => ({
  city:
    address.city ||
    address.town ||
    address.village ||
    address.county ||
    address.state ||
    fallback,
  locality:
    address.suburb ||
    address.neighbourhood ||
    address.quarter ||
    address.hamlet ||
    address.residential ||
    fallback,
});

const SEARCH_LIMIT = 6;

/**
 * Search for several matching places so the picker can offer suggestions while
 * the user types (like a map app's autocomplete) instead of silently choosing
 * the first result. Nominatim can return near-duplicates for the same spot, so
 * results are de-duplicated by rounded coordinates before they are capped.
 */
export const searchLocations = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const query = String(req.query.q ?? '').trim();
    if (query.length < 2) {
      return sendError(res, 400, 'Enter at least 2 characters to search');
    }

    const requestedLimit = Number(req.query.limit);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 10)
      : SEARCH_LIMIT;

    // Ask for a few extra rows so duplicate spots can be dropped without
    // leaving the suggestion list short.
    const results = await fetchFromNominatim(
      `/search?format=jsonv2&addressdetails=1&limit=${Math.min(
        limit * 2,
        20
      )}&q=${encodeURIComponent(query)}`
    );
    if (!Array.isArray(results) || !results.length) {
      return sendSuccess(res, 200, 'No places found', []);
    }

    const places: Array<{
      label: string;
      name: string;
      type: string;
      coordinates: [number, number];
      city: string;
      locality: string;
    }> = [];
    const seen = new Set<string>();

    for (const result of results) {
      if (!result || result.lat == null || result.lon == null) continue;

      const longitude = Number(result.lon);
      const latitude = Number(result.lat);
      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) continue;

      const key = `${longitude.toFixed(3)},${latitude.toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const names = placeName(result.address, result.name);
      places.push({
        label: result.display_name ?? '',
        name: result.name ?? '',
        type: result.addresstype ?? result.type ?? '',
        coordinates: [longitude, latitude],
        city: names.city,
        locality: names.locality,
      });

      if (places.length >= limit) break;
    }

    return sendSuccess(res, 200, 'Places retrieved successfully', places);
  } catch (error) {
    next(error);
  }
};

export const reverseGeocode = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const longitude = Number(req.query.longitude);
    const latitude = Number(req.query.latitude);
    if (
      Number.isNaN(longitude) ||
      Number.isNaN(latitude) ||
      Math.abs(longitude) > 180 ||
      Math.abs(latitude) > 90
    ) {
      return sendError(res, 400, 'Valid longitude and latitude are required');
    }

    const result = await fetchFromNominatim(
      `/reverse?format=jsonv2&addressdetails=1&lat=${latitude}&lon=${longitude}`
    );
    const names = placeName(result?.address, result?.display_name?.split(',')[0] ?? '');

    return sendSuccess(res, 200, 'Location resolved successfully', {
      label: result?.display_name ?? '',
      city: names.city,
      locality: names.locality,
    });
  } catch (error) {
    next(error);
  }
};

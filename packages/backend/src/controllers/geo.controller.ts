import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const USER_AGENT =
  process.env.NOMINATIM_USER_AGENT ||
  'NeighbourhoodConnect/1.0 (location picker for neighbourhood activities)';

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

    const results = await fetchFromNominatim(
      `/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(query)}`
    );
    if (!Array.isArray(results) || !results.length) {
      return sendSuccess(res, 200, 'No places found', []);
    }

    const places = results.map((result: any) => {
      const names = placeName(result.address, result.name);
      return {
        label: result.display_name,
        coordinates: [Number(result.lon), Number(result.lat)],
        city: names.city,
        locality: names.locality,
      };
    });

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

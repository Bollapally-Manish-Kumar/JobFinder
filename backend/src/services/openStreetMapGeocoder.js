import axios from 'axios';
import prisma from '../utils/prisma.js';

const REQUEST_INTERVAL_MS = 1100;
const GEOCODER_LOCK_ID = 592843761;
const getGeocoderUrl = () => (
  process.env.OSM_GEOCODER_URL || 'https://nominatim.openstreetmap.org/search'
);

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export function normalizeGeocodeLocation(location) {
  if (typeof location !== 'string') {
    const error = new Error('A location string is required.');
    error.status = 400;
    throw error;
  }

  const normalized = location.trim().replace(/\s+/g, ' ').replace(/,?\s*india$/i, '');
  if (
    !normalized ||
    normalized.length > 120 ||
    !/^[\p{L}\p{N}\s,.'()&/-]+$/u.test(normalized)
  ) {
    const error = new Error('The location is invalid or too long.');
    error.status = 400;
    throw error;
  }

  return {
    key: normalized.toLowerCase(),
    query: normalized
  };
}

export function parseNominatimResult(result) {
  const latitude = Number(result?.lat);
  const longitude = Number(result?.lon);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < 6 || latitude > 38 ||
    longitude < 68 || longitude > 98
  ) {
    return { latitude: null, longitude: null, displayName: null };
  }

  return {
    latitude,
    longitude,
    displayName: typeof result.display_name === 'string' ? result.display_name : null
  };
}

export async function geocodeIndianLocation(location, database = prisma) {
  const { key, query } = normalizeGeocodeLocation(location);
  const cached = await database.geocodedLocation.findUnique({
    where: { normalizedLocation: key }
  });
  if (cached) return cached;

  return database.$transaction(async (transaction) => {
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(${GEOCODER_LOCK_ID}::bigint)`;

    const cachedAfterLock = await transaction.geocodedLocation.findUnique({
      where: { normalizedLocation: key }
    });
    if (cachedAfterLock) return cachedAfterLock;

    await delay(REQUEST_INTERVAL_MS);
    const response = await axios.get(getGeocoderUrl(), {
      params: {
        q: `${query}, India`,
        format: 'jsonv2',
        countrycodes: 'in',
        limit: 1
      },
      headers: {
        'User-Agent': 'GoAxonAI/1.0 (https://www.goaxonai.in/job-map)',
        Referer: 'https://www.goaxonai.in/job-map'
      },
      timeout: 10000
    });
    const coordinates = parseNominatimResult(response.data?.[0]);

    return transaction.geocodedLocation.create({
      data: {
        normalizedLocation: key,
        ...coordinates
      }
    });
  }, {
    maxWait: 180000,
    timeout: 180000
  });
}

import { defineSecret } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

const cscApiKey = defineSecret('CSC_API_KEY');
const apiBaseUrl = 'https://api.countrystatecity.in/v1';
const cacheDurationMs = 12 * 60 * 60 * 1000;
const cache = new Map();
const requestWindows = new Map();

const validCode = (value) => typeof value === 'string' && /^[A-Z]{2}$/.test(value);
const validStateCode = (value) => typeof value === 'string' && /^[A-Z0-9]{2,3}$/.test(value);

const enforceRateLimit = (request) => {
  const clientIp = request.rawRequest.ip;
  if (!clientIp) return;

  const now = Date.now();
  if (requestWindows.size >= 10000 && !requestWindows.has(clientIp)) {
    requestWindows.delete(requestWindows.keys().next().value);
  }
  const window = requestWindows.get(clientIp);
  if (!window || now - window.startedAt >= 10 * 60 * 1000) {
    requestWindows.set(clientIp, { startedAt: now, count: 1 });
    return;
  }
  if (window.count >= 60) {
    throw new HttpsError('resource-exhausted', 'Too many location lookups. Try again shortly.');
  }
  window.count += 1;
};

const getEndpoint = (data) => {
  if (!data || typeof data !== 'object') {
    throw new HttpsError('invalid-argument', 'A location lookup type is required.');
  }
  if (data.type === 'countries') return { path: '/countries', type: 'country' };
  if (data.type === 'states' && validCode(data.countryCode)) {
    return { path: `/countries/${data.countryCode}/states`, type: 'state' };
  }
  if (data.type === 'cities' && validCode(data.countryCode) && validStateCode(data.stateCode)) {
    return {
      path: `/countries/${data.countryCode}/states/${data.stateCode}/cities`,
      type: 'city',
    };
  }
  throw new HttpsError('invalid-argument', 'The requested location lookup is invalid.');
};

const toOptions = (records, type) => {
  if (!Array.isArray(records)) {
    throw new HttpsError('unavailable', 'The location service returned an invalid response.');
  }
  return records.flatMap((record) => {
    if (!record || typeof record.name !== 'string' || !record.name) return [];
    if (type !== 'city' && typeof record.iso2 !== 'string') return [];
    return [{
      ...(typeof record.id === 'number' ? { id: record.id } : {}),
      name: record.name,
      ...(typeof record.iso2 === 'string' ? { iso2: record.iso2 } : {}),
    }];
  });
};

export const geographyLookup = onCall(
  { secrets: [cscApiKey], timeoutSeconds: 30, maxInstances: 3 },
  async (request) => {
    const endpoint = getEndpoint(request.data);
    enforceRateLimit(request);
    const cached = cache.get(endpoint.path);
    if (cached && cached.expiresAt > Date.now()) return cached.options;

    const apiKey = cscApiKey.value();
    if (!apiKey) {
      throw new HttpsError('failed-precondition', 'The location API key is not configured.');
    }

    let response;
    try {
      response = await fetch(`${apiBaseUrl}${endpoint.path}`, {
        headers: { 'X-CSCAPI-KEY': apiKey },
        signal: AbortSignal.timeout(10000),
      });
    } catch (error) {
      console.error('Country State City API request failed:', error);
      throw new HttpsError('unavailable', 'The location service is temporarily unavailable.');
    }

    if (!response.ok) {
      console.error(`Country State City API returned HTTP ${response.status} for ${endpoint.path}.`);
      throw new HttpsError(
        response.status === 429 ? 'resource-exhausted' : 'unavailable',
        response.status === 429
          ? 'The location service has reached its request limit. Try again later.'
          : 'The location service could not provide suggestions.',
      );
    }

    let records;
    try {
      records = await response.json();
    } catch (error) {
      console.error('Country State City API returned invalid JSON:', error);
      throw new HttpsError('unavailable', 'The location service returned an invalid response.');
    }

    const options = toOptions(records, endpoint.type);
    if (cache.size >= 250) cache.delete(cache.keys().next().value);
    cache.set(endpoint.path, { options, expiresAt: Date.now() + cacheDurationMs });
    return options;
  },
);

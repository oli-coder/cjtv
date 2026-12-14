import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export interface GeographyOption {
  id?: number;
  name: string;
  iso2?: string;
}

export type GeographyLookup =
  | { type: 'countries' }
  | { type: 'states'; countryCode: string }
  | { type: 'cities'; countryCode: string; stateCode: string };

const lookupGeography = httpsCallable<GeographyLookup, GeographyOption[]>(functions, 'geographyLookup');
const responseCache = new Map<string, Promise<GeographyOption[]>>();

const requestGeography = async (lookup: GeographyLookup): Promise<GeographyOption[]> => {
  if (!import.meta.env.DEV) {
    return (await lookupGeography(lookup)).data;
  }

  const response = await fetch('/api/geography', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lookup),
  });
  if (!response.ok) {
    const result = await response.json() as { error?: string };
    throw new Error(result.error || `Location lookup failed (${response.status}).`);
  }
  return await response.json() as GeographyOption[];
};

export const getGeography = (lookup: GeographyLookup): Promise<GeographyOption[]> => {
  const cacheKey = JSON.stringify(lookup);
  const cached = responseCache.get(cacheKey);
  if (cached) return cached;

  const request = requestGeography(lookup)
    .catch((error: unknown) => {
      responseCache.delete(cacheKey);
      throw error;
    });
  responseCache.set(cacheKey, request);
  return request;
};

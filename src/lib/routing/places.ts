import type { Coordinates } from '@/contracts';

export const CURATED_PLACES = [
  { id: 'fort-washington', name: 'Fort Washington Station', latitude: 40.136498, longitude: -75.213278 },
  { id: 'chestnut-hill', name: 'Chestnut Hill Loop', latitude: 40.077715, longitude: -75.208298 },
] as const;

export function findPlace(value: unknown) {
  if (!value || typeof value !== 'object') return undefined;
  const c = value as Coordinates;
  return CURATED_PLACES.find(p => c.latitude === p.latitude && c.longitude === p.longitude);
}

export function validateRequest(value: unknown, now = Date.now()) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Choose an origin and destination.');
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(k => !['origin', 'destination', 'mode', 'departureTime'].includes(k))) throw new Error('Unexpected request field.');
  const origin = findPlace(v.origin), destination = findPlace(v.destination);
  if (!origin || !destination || origin.id === destination.id) throw new Error('Choose two different places from the list.');
  if (v.mode !== undefined && v.mode !== 'demo' && v.mode !== 'google') throw new Error('Choose a supported journey mode.');
  let departureTime: string | undefined;
  if (v.departureTime !== undefined) {
    if (typeof v.departureTime !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(v.departureTime)) throw new Error('Departure time must be a UTC timestamp.');
    const time = Date.parse(v.departureTime);
    if (!Number.isFinite(time) || time < now - 7 * 86400000 || time > now + 100 * 86400000) throw new Error('Departure time must be within the supported transit window.');
    departureTime = new Date(time).toISOString();
  }
  return { origin, destination, departureTime, mode: v.mode === 'demo' ? 'demo' as const : 'google' as const };
}

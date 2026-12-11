import { CURATED_PLACES } from '@/lib/routing/places';
import { normalizeTransitland } from './normalize';

export class TransitlandError extends Error {
  constructor(public readonly code: string, public readonly status: number, message: string) { super(message); }
}
const invalid = () => new TransitlandError('invalid_request', 400, 'Choose distinct curated places and a valid UTC departure time within the next seven days.');

export function validateInput(value: unknown, now = Date.now()) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid();
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(key => !['originId', 'destinationId', 'departureTime', 'confirmLiveCall'].includes(key)) || v.confirmLiveCall !== true) throw invalid();
  const origin = CURATED_PLACES.find(p => p.id === v.originId);
  const destination = CURATED_PLACES.find(p => p.id === v.destinationId);
  if (!origin || !destination || origin.id === destination.id || typeof v.departureTime !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v.departureTime)) throw invalid();
  const timestamp = Date.parse(v.departureTime);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== v.departureTime.replace('Z', '.000Z') ||
      timestamp < now || timestamp > now + 7 * 86400000) throw invalid();
  return { origin, destination, departureTime: v.departureTime };
}

export interface ProviderConfig { enabled: boolean; apiKey?: string }
export interface ProviderDependencies {
  fetch: typeof fetch;
  // Must atomically reserve one attempt in a durable, shared ledger. Never refund.
  reserve: () => Promise<boolean>;
  now?: () => number;
}

export async function planTransitland(input: unknown, config: ProviderConfig, dependencies: ProviderDependencies) {
  if (!config.enabled) throw new TransitlandError('disabled', 503, 'Transitland live requests are disabled.');
  if (!config.apiKey) throw new TransitlandError('configuration', 503, 'Transitland is not configured.');
  const request = validateInput(input, dependencies.now?.());
  // SEPTA corridor only; use the origin timezone rather than server/Vercel timezone.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(request.departureTime));
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  const url = new URL('https://transit.land/api/v2/routing/otp/plan');
  url.search = new URLSearchParams({
    fromPlace: `${request.origin.latitude},${request.origin.longitude}`,
    toPlace: `${request.destination.latitude},${request.destination.longitude}`,
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}:${part('second')}`,
    maxItineraries: '1', useFallbackDates: 'false', ignoreRealtimeUpdates: 'true',
    includeWalkingItinerary: 'false', fallbackWalkingItinerary: 'false', allowWalkingItinerary: 'false',
  }).toString();
  let permitted: boolean;
  try { permitted = await dependencies.reserve(); }
  catch { throw new TransitlandError('quota_unavailable', 503, 'The live request budget could not be verified.'); }
  if (permitted !== true) throw new TransitlandError('quota_exhausted', 429, 'The live request budget is exhausted or inactive.');
  try {
    // Exactly one attempt. Redirects and retries could spend additional quota or leak headers.
    const response = await dependencies.fetch(url, {
      method: 'GET', headers: { apikey: config.apiKey, Accept: 'application/json' },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new TransitlandError(response.status === 429 ? 'provider_quota' : 'provider_error', 502, 'Transitland rejected the request. No automatic retry was made.');
    }
    const data = await readJson(response, 1024 * 1024);
    try { return normalizeTransitland(data, request.origin.name, request.destination.name); }
    catch { throw new TransitlandError('no_journey', 422, 'Transitland returned no usable transit journey.'); }
  } catch (cause) {
    if (cause instanceof TransitlandError) throw cause;
    throw new TransitlandError('provider_unavailable', 502, 'Transitland could not complete the request. No automatic retry was made.');
  }
}

export async function readJson(message: Request | Response, maxBytes: number): Promise<unknown> {
  const reader = message.body?.getReader();
  if (!reader) throw new Error('Missing body.');
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); throw new TransitlandError('body_too_large', 413, 'Body is too large.'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(result));
}

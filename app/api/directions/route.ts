import { NextResponse } from 'next/server';
import { DEMO_STOPS } from '@/lib/data/stops';
import { createDemoJourney } from '@/lib/routing/demo';
import { normalizeGoogleResponse } from '@/lib/routing/normalize';
import { validateRequest } from '@/lib/routing/places';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' };
const error = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });
const FIELD_MASK = ['routes.duration', 'routes.legs.steps.travelMode', 'routes.legs.steps.staticDuration', 'routes.legs.steps.navigationInstruction.instructions', 'routes.legs.steps.transitDetails.stopDetails', 'routes.legs.steps.transitDetails.headsign', 'routes.legs.steps.transitDetails.stopCount', 'routes.legs.steps.transitDetails.transitLine.name', 'routes.legs.steps.transitDetails.transitLine.nameShort', 'routes.legs.steps.transitDetails.transitLine.agencies.name'].join(',');

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.includes('application/json')) return error('Send a JSON request.', 415);
  let input: ReturnType<typeof validateRequest>;
  try {
    // Bound the body even when Content-Length is missing or dishonest.
    const reader = request.body?.getReader();
    if (!reader) return error('A request body is required.', 400);
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) {
      const part = await reader.read(); if (part.done) break;
      length += part.value.byteLength;
      if (length > 4096) { await reader.cancel(); return error('Request is too large.', 413); }
      chunks.push(part.value);
    }
    const body = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
    input = validateRequest(JSON.parse(new TextDecoder().decode(body)));
  } catch (cause) { return error(cause instanceof SyntaxError ? 'Invalid JSON request.' : cause instanceof Error ? cause.message : 'Invalid request.', 400); }
  if (input.mode === 'demo') return NextResponse.json(createDemoJourney(input.origin.id), { headers });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return error('Live directions are not configured. Choose the hand-authored demo to explore stop photos.', 503);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST', cache: 'no-store', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELD_MASK },
      body: JSON.stringify({ origin: { location: { latLng: { latitude: input.origin.latitude, longitude: input.origin.longitude } } }, destination: { location: { latLng: { latitude: input.destination.latitude, longitude: input.destination.longitude } } }, travelMode: 'TRANSIT', computeAlternativeRoutes: true, transitPreferences: { allowedTravelModes: ['BUS'] }, languageCode: 'en-US', ...(input.departureTime ? { departureTime: input.departureTime } : {}) }),
    });
    if (!response.ok) return error(response.status === 429 ? 'Live directions are busy. Please try again shortly.' : 'Live directions are unavailable. Please try again or explicitly choose demo mode.', 502);
    const data: unknown = await response.json();
    try { return NextResponse.json(normalizeGoogleResponse(data, input.origin.name, input.destination.name, DEMO_STOPS), { headers }); }
    catch { return error('No usable transit journey was returned. Try another departure time.', 422); }
  } catch { return error(controller.signal.aborted ? 'Live directions timed out. Please try again.' : 'Unable to reach live directions. Please try again.', 504); }
  finally { clearTimeout(timeout); }
}

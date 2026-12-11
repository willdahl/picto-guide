import type { Journey, JourneyLocation, JourneyStep } from '@/contracts';

// Kept local until the coordinator approves adding a provider to the shared contract.
export type TransitlandJourney = Omit<Journey, 'source'> & {
  source: 'transitland';
  attribution: { label: string; url: string };
};

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid provider response.');
  return value as Record<string, unknown>;
}
function label(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.slice(0, 300) : fallback;
}
function duration(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Invalid duration.');
  return `${Math.ceil(value / 60)} min`;
}
function location(value: unknown): JourneyLocation {
  const v = record(value);
  if (typeof v.lat !== 'number' || !Number.isFinite(v.lat) || Math.abs(v.lat) > 90 ||
      typeof v.lon !== 'number' || !Number.isFinite(v.lon) || Math.abs(v.lon) > 180) throw new Error('Invalid location.');
  // Provider IDs/names alone do not establish a directional canonical photo match.
  return { name: label(v.name, 'Unnamed location'), latitude: v.lat, longitude: v.lon, matchStatus: 'unmatched' };
}

export function normalizeTransitland(value: unknown, originName: string, destinationName: string): TransitlandJourney {
  const root = record(value);
  if (root.error) throw new Error('Provider could not plan this journey.');
  const plan = record(root.plan);
  if (!Array.isArray(plan.itineraries) || !plan.itineraries.length) throw new Error('No transit journey found.');
  const itinerary = record(plan.itineraries[0]);
  if (!Array.isArray(itinerary.legs) || !itinerary.legs.length || itinerary.legs.length > 64) throw new Error('Invalid itinerary.');
  const steps: JourneyStep[] = itinerary.legs.map((value, index) => {
    const leg = record(value);
    const from = location(leg.from), to = location(leg.to);
    if (leg.mode === 'WALK' && leg.transitLeg !== true) {
      return { id: `transitland-${index}`, kind: 'walk', instruction: `Walk from ${from.name} to ${to.name}.`, duration: duration(leg.duration) };
    }
    if (leg.transitLeg !== true || typeof leg.mode !== 'string' || leg.mode === 'WALK') throw new Error('Unsupported leg.');
    const routeLabel = label(leg.routeShortName, label(leg.routeLongName, 'Transit'));
    const headsign = label(leg.headsign, '');
    return {
      id: `transitland-${index}`, kind: 'transit', routeLabel, headsign,
      instruction: `Take ${routeLabel}${headsign ? ` toward ${headsign}` : ''} from ${from.name} to ${to.name}.`,
      duration: duration(leg.duration), boarding: from, alighting: to,
    };
  });
  if (!steps.some(step => step.kind === 'transit')) throw new Error('No transit journey found.');
  return {
    source: 'transitland', originName, destinationName, duration: duration(itinerary.duration), steps,
    warnings: ['Schedule-based transit directions; service may change.', 'Walking steps do not include street-by-street instructions.', 'Stop photo matches have not been verified for this provider.'],
    attribution: { label: 'Transitland', url: 'https://www.transit.land/terms' },
  };
}

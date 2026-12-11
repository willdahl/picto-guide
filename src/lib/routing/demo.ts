import type { Journey, JourneyLocation, Stop } from '@/contracts';
import { DEMO_STOPS } from '@/lib/data/stops';
import { CURATED_PLACES } from './places';

export function createDemoJourney(originId: string): Journey {
  const southbound = originId === 'fort-washington';
  const origin = CURATED_PLACES[southbound ? 0 : 1], destination = CURATED_PLACES[southbound ? 1 : 0];
  // Explicit agency IDs from the shared SEPTA seed; reverse loop boarding is not yet verified.
  const fort = DEMO_STOPS.find(s => s.sourceStopId === (southbound ? '27136' : '27016'));
  const chestnut = southbound ? DEMO_STOPS.find(s => s.sourceStopId === '21222') : undefined;
  const boardingStop = southbound ? fort : chestnut, alightingStop = southbound ? chestnut : fort;
  const location = (stop: Stop | undefined, place: typeof origin): JourneyLocation => stop ? { name: stop.name, latitude: stop.latitude, longitude: stop.longitude, matchedStopId: stop.id, matchStatus: 'confirmed' } : { name: place.name, latitude: place.latitude, longitude: place.longitude, matchStatus: 'unmatched' };
  return {
    source: 'demo', originName: origin.name, destinationName: destination.name,
    warnings: ['Hand-authored demonstration, not live directions or a timetable. Check current SEPTA service before traveling.', 'Community photos come from the shared stop library. Demo uploads stay in this browser.'],
    steps: [
      { id: 'demo-approach', kind: 'walk', instruction: `Find the Route 94 boarding point at ${origin.name}.` },
      { id: 'demo-ride', kind: 'transit', instruction: `Board Route 94 toward ${southbound ? 'Chestnut Hill' : 'Montgomery Mall'}.`, routeLabel: '94', headsign: boardingStop?.headsign ?? (southbound ? 'Chestnut Hill' : 'Montgomery Mall'), boarding: location(boardingStop, origin), alighting: location(alightingStop, destination) },
      { id: 'demo-arrive', kind: 'walk', instruction: `Leave the bus at ${destination.name}. Check crossings and local signs as you continue.` },
    ],
  };
}

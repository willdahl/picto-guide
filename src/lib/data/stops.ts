import type { Stop } from '@/contracts';

// Official SEPTA Stops + BusSchedules feeds, checked 2026-12-10.
// Curated timing points, NOT a complete stop inventory. Sequence is curated order.
export const DEMO_STOPS: Stop[] = [
  { id: '94000000-0000-4000-8000-000000027136', agency: 'SEPTA', sourceStopId: '27136', name: 'Bethlehem Pk & Station Av', latitude: 40.136498, longitude: -75.213278, routeId: '94', headsign: 'Chestnut Hill', directionLabel: 'Toward Chestnut Hill', locality: 'Fort Washington', sequence: 1, verified: true },
  { id: '94000000-0000-4000-8000-000000001630', agency: 'SEPTA', sourceStopId: '1630', name: 'Bethlehem Pk & Springfield Av - MBFS', latitude: 40.110553, longitude: -75.214174, routeId: '94', headsign: 'Chestnut Hill', directionLabel: 'Toward Chestnut Hill', locality: 'Flourtown', sequence: 2, verified: true },
  { id: '94000000-0000-4000-8000-000000021222', agency: 'SEPTA', sourceStopId: '21222', name: 'Chestnut Hill Loop', latitude: 40.077715, longitude: -75.208298, routeId: '94', headsign: 'Chestnut Hill', directionLabel: 'Chestnut Hill arrival / terminus', locality: 'Chestnut Hill', sequence: 3, verified: true },
  { id: '94000000-0000-4000-8000-000000027016', agency: 'SEPTA', sourceStopId: '27016', name: 'Bethlehem Pk & Station Av', latitude: 40.136355, longitude: -75.213101, routeId: '94', headsign: 'Montgomery Mall', directionLabel: 'Toward Montgomery Mall (opposite direction)', locality: 'Fort Washington', sequence: 4, verified: true },
];

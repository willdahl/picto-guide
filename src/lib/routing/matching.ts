import type { Coordinates, JourneyLocation, Photo, Stop } from '@/contracts';

export const normalized = (value: string) => value.toLowerCase().replace(/\b(avenue|ave)\b/g, 'av').replace(/\b(pike|pk)\b/g, 'pk').replace(/\b(street|st)\b/g, 'st').replace(/[^a-z0-9]/g, '');
export function distanceMeters(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  const x = (b.longitude - a.longitude) * rad * Math.cos((a.latitude + b.latitude) * rad / 2);
  const y = (b.latitude - a.latitude) * rad;
  return 6371000 * Math.hypot(x, y);
}

// Google has no agency stop ID. Never infer identity from proximity alone.
// Canonical source IDs and verified directional records must exist first.
export function matchStop(location: JourneyLocation, agencyNames: string[], route: string, headsign: string, stops: Stop[]): JourneyLocation {
  const agencyOk = agencyNames.some(name => ['septa', 'southeasternpennsylvaniatransportationauthority'].includes(normalized(name)));
  if (!agencyOk || route !== '94' || !headsign) return location;
  const candidates = stops.filter(s => s.verified && /^\d+$/.test(s.sourceStopId) && normalized(s.agency) === 'septa' && s.routeId === route && normalized(s.headsign) === normalized(headsign) && normalized(s.name) === normalized(location.name) && distanceMeters(s, location) <= 25);
  if (candidates.length === 1) return { ...location, matchedStopId: candidates[0].id, matchStatus: 'confirmed' };
  return { ...location, matchStatus: candidates.length > 1 ? 'ambiguous' : 'unmatched' };
}

export function compatiblePhotos(photos: Photo[], stopId: string, route?: string, headsign?: string) {
  return photos.filter(p => p.stopId === stopId && p.status === 'active' && (!p.routeId || p.routeId === route) && (!p.headsign || (!!headsign && normalized(p.headsign) === normalized(headsign))));
}

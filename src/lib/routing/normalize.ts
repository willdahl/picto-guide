import type { Journey, JourneyLocation, JourneyStep, Stop } from '@/contracts';
import { matchStop } from './matching';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => v !== null && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {};
const list = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
const str = (v: unknown): string => typeof v === 'string' ? v.slice(0, 1000) : '';
export function durationText(value: unknown): string | undefined {
  const match = typeof value === 'string' && /^(\d+(?:\.\d+)?)s$/.exec(value);
  if (!match) return undefined;
  const minutes = Math.ceil(Number(match[1]) / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}
function location(value: unknown): JourneyLocation | undefined {
  const stop = obj(value), ll = obj(obj(stop.location).latLng);
  if (typeof ll.latitude !== 'number' || typeof ll.longitude !== 'number' || !Number.isFinite(ll.latitude) || !Number.isFinite(ll.longitude) || Math.abs(ll.latitude) > 90 || Math.abs(ll.longitude) > 180) return undefined;
  return { name: str(stop.name) || 'Unnamed transit stop', latitude: ll.latitude, longitude: ll.longitude, matchStatus: 'unmatched' };
}
function routeSteps(route: Obj) { return list(route.legs).flatMap(l => list(obj(l).steps)); }
export function normalizeGoogleResponse(value: unknown, originName: string, destinationName: string, stops: Stop[]): Journey {
  const routes = list(obj(value).routes).map(obj).filter(r => routeSteps(r).length);
  const route = routes.find(r => routeSteps(r).some(s => str(obj(obj(obj(s).transitDetails).transitLine).nameShort) === '94')) ?? routes[0];
  if (!route) throw new Error('No transit journey was returned. Try another departure time.');
  const steps: JourneyStep[] = routeSteps(route).map((raw, index) => {
    const step = obj(raw), transit = obj(step.transitDetails), line = obj(transit.transitLine);
    if (step.travelMode !== 'WALK' && step.travelMode !== 'TRANSIT') throw new Error('The provider returned an unsupported travel step.');
    const duration = durationText(step.staticDuration);
    if (step.travelMode === 'WALK') return { id: `step-${index}`, kind: 'walk', instruction: str(obj(step.navigationInstruction).instructions) || 'Walk to the next stop.', duration };
    const routeLabel = str(line.nameShort) || str(line.name) || 'Transit';
    const headsign = str(transit.headsign), details = obj(transit.stopDetails);
    const agencies = list(line.agencies).map(a => str(obj(a).name));
    const board = location(details.departureStop), alight = location(details.arrivalStop);
    const boarding = board && matchStop(board, agencies, routeLabel, headsign, stops);
    const alighting = alight && matchStop(alight, agencies, routeLabel, headsign, stops);
    return { id: `step-${index}`, kind: 'transit', instruction: str(obj(step.navigationInstruction).instructions) || `Take ${routeLabel}${headsign ? ` toward ${headsign}` : ''}.`, routeLabel, headsign: headsign || undefined, duration, boarding, alighting, stopCount: typeof transit.stopCount === 'number' && Number.isInteger(transit.stopCount) && transit.stopCount >= 0 ? transit.stopCount : undefined };
  });
  const warnings = ['Transit schedules can change. Check the route and destination sign before boarding.'];
  if (!steps.some(s => s.kind === 'transit' && s.routeLabel === '94')) warnings.push('This journey does not use Route 94. Photo coverage is currently limited to the Route 94 corridor.');
  if (steps.some(s => s.kind === 'transit' && (s.boarding?.matchStatus !== 'confirmed' || s.alighting?.matchStatus !== 'confirmed'))) warnings.push('Some stops could not be matched confidently. Photos are shown only for confirmed directional matches.');
  return { source: 'google', originName, destinationName, duration: durationText(route.duration), steps, warnings };
}

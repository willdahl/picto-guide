import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { JourneyLocation, Photo } from '@/contracts';
import { DEMO_STOPS } from '@/lib/data/stops';
import { compatiblePhotos, matchStop } from './matching';
import { normalizeGoogleResponse } from './normalize';
import { CURATED_PLACES, validateRequest } from './places';
import { createDemoJourney } from './demo';

const stop = DEMO_STOPS.find(s => s.sourceStopId === '27136')!;
const location: JourneyLocation = { name: stop.name, latitude: stop.latitude, longitude: stop.longitude, matchStatus: 'unmatched' };
const transit = (route = '94', headsign = 'Chestnut Hill') => ({ travelMode: 'TRANSIT', staticDuration: '901s', transitDetails: { headsign, transitLine: { nameShort: route, agencies: [{ name: 'SEPTA' }] }, stopDetails: { departureStop: { name: stop.name, location: { latLng: { latitude: stop.latitude, longitude: stop.longitude } } }, arrivalStop: { name: 'Unsupported stop', location: { latLng: { latitude: 40, longitude: -75 } } } }, stopCount: 4 } });
const route = (steps: unknown[]) => ({ duration: '1800s', legs: [{ steps }] });

test('verified route, name, direction and coordinates match a canonical source stop', () => {
  assert.equal(matchStop(location, ['SEPTA'], '94', 'Chestnut Hill', DEMO_STOPS).matchedStopId, stop.id);
});
test('nearby wrong-side stop, unknown headsign, agency, route and unverified data never attach photos', () => {
  for (const [agency, line, headsign] of [['SEPTA', '94', 'Unknown'], ['Other', '94', 'Chestnut Hill'], ['SEPTA', '95', 'Chestnut Hill']]) assert.equal(matchStop(location, [agency], line, headsign, DEMO_STOPS).matchStatus, 'unmatched');
  assert.equal(matchStop({ ...location, name: 'Nearby unrelated stop' }, ['SEPTA'], '94', 'Chestnut Hill', DEMO_STOPS).matchStatus, 'unmatched');
  assert.equal(matchStop(location, ['SEPTA'], '94', 'Chestnut Hill', [{ ...stop, verified: false }]).matchStatus, 'unmatched');
  const opposite = matchStop(location, ['SEPTA'], '94', 'Montgomery Mall', DEMO_STOPS);
  assert.notEqual(opposite.matchedStopId, stop.id);
});
test('duplicate directional candidates remain ambiguous', () => {
  assert.equal(matchStop(location, ['SEPTA'], '94', 'Chestnut Hill', [stop, { ...stop, id: 'duplicate' }]).matchStatus, 'ambiguous');
});
test('normalization prefers a Route 94 alternative and preserves walk / actual line details', () => {
  const result = normalizeGoogleResponse({ routes: [route([transit('95')]), route([{ travelMode: 'WALK', navigationInstruction: { instructions: 'Walk to the stop' } }, transit()])] }, 'A', 'B', DEMO_STOPS);
  assert.equal(result.source, 'google'); assert.equal(result.duration, '30 min'); assert.equal(result.steps[0].kind, 'walk');
  assert.equal(result.steps[1].routeLabel, '94'); assert.equal(result.steps[1].duration, '16 min'); assert.equal(result.steps[1].boarding?.matchedStopId, stop.id);
  assert.equal(result.steps[1].alighting?.matchStatus, 'unmatched');
});
test('non-94 route is displayed honestly; empty and unsupported responses fail', () => {
  const result = normalizeGoogleResponse({ routes: [route([transit('95')])] }, 'A', 'B', DEMO_STOPS);
  assert.equal(result.steps[0].routeLabel, '95'); assert.ok(result.warnings.some(w => w.includes('does not use Route 94')));
  assert.throws(() => normalizeGoogleResponse({}, 'A', 'B', DEMO_STOPS));
  assert.throws(() => normalizeGoogleResponse({ routes: [route([{ travelMode: 'DRIVE' }])] }, 'A', 'B', DEMO_STOPS));
});
test('missing or malformed transit location is not guessed', () => {
  const step = transit(); step.transitDetails.stopDetails.departureStop.location.latLng.latitude = NaN;
  assert.equal(normalizeGoogleResponse({ routes: [route([step])] }, 'A', 'B', DEMO_STOPS).steps[0].boarding, undefined);
});
test('curated validation rejects arbitrary inputs, same place and invalid times', () => {
  const input = { origin: CURATED_PLACES[0], destination: CURATED_PLACES[1], mode: 'demo' };
  assert.equal(validateRequest(input).mode, 'demo');
  for (const change of [{ origin: { latitude: 1, longitude: 2 } }, { destination: input.origin }, { mode: 'fallback' }, { departureTime: 'tomorrow' }, { departureTime: '2000-01-01T00:00:00Z' }, { unexpected: true }]) assert.throws(() => validateRequest({ ...input, ...change }));
});
test('demo uses explicit shared source IDs and never claims live timing', () => {
  const demo = createDemoJourney('fort-washington');
  assert.equal(demo.source, 'demo'); assert.equal(demo.duration, undefined); assert.equal(demo.steps[1].boarding?.matchedStopId, stop.id);
  assert.equal(demo.steps[1].alighting?.matchedStopId, DEMO_STOPS.find(s => s.sourceStopId === '21222')?.id);
  assert.equal(createDemoJourney('chestnut-hill').steps[1].boarding?.matchStatus, 'unmatched');
});
test('photo metadata excludes removed, wrong stop, wrong route and opposite headsign', () => {
  const base = { stopId: stop.id, status: 'active' } as Photo;
  assert.equal(compatiblePhotos([base, { ...base, status: 'flagged' }, { ...base, stopId: 'other' }, { ...base, routeId: '95' }, { ...base, headsign: 'Montgomery Mall' }], stop.id, '94', 'Chestnut Hill').length, 1);
});

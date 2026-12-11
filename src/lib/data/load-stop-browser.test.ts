import test from 'node:test';
import assert from 'node:assert/strict';
import { loadStopBrowser } from './load-stop-browser';
import { DEMO_STOPS } from './stops';

test('missing database views preserve all verified directional stops', async () => {
  const fail = async (): Promise<never> => { throw { code: 'PGRST205' }; };
  const result = await loadStopBrowser({ searchStops: fail, listPhotos: fail });
  assert.deepEqual(result.stops, DEMO_STOPS);
  assert.equal(result.stops.filter(s => s.locality === 'Fort Washington').length, 2);
  assert.deepEqual(result.photos, []);
  assert.equal(result.usingLocalStops, true);
  assert.equal(result.photosUnavailable, true);
});
test('photo failure does not discard successfully loaded stop data', async () => {
  const result = await loadStopBrowser({ searchStops: async () => [DEMO_STOPS[0]], listPhotos: async () => { throw new Error('offline'); } });
  assert.deepEqual(result.stops, [DEMO_STOPS[0]]);
  assert.equal(result.usingLocalStops, false);
  assert.equal(result.photosUnavailable, true);
});
test('successful empty database results are preserved without silently inserting demo data', async () => {
  const result = await loadStopBrowser({ searchStops: async () => [], listPhotos: async () => [] });
  assert.deepEqual(result, { stops: [], photos: [], usingLocalStops: false, photosUnavailable: false });
});

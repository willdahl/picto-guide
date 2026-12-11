import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../../../app/api/directions/route';
import { CURATED_PLACES } from './places';

const payload = { origin: CURATED_PLACES[0], destination: CURATED_PLACES[1], mode: 'demo' };
const request = (body: unknown) => new Request('http://localhost/api/directions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
test('endpoint returns explicitly labeled demo and no-store headers', async () => {
  const response = await POST(request(payload));
  assert.equal(response.status, 200); assert.match(response.headers.get('cache-control')!, /no-store/);
  assert.equal((await response.json()).source, 'demo');
});
test('endpoint rejects malformed, oversized and non-curated requests', async () => {
  assert.equal((await POST(new Request('http://localhost', { method: 'POST', body: '{}' }))).status, 415);
  assert.equal((await POST(request({ ...payload, origin: { latitude: 1, longitude: 1 } }))).status, 400);
  assert.equal((await POST(request({ extra: 'x'.repeat(5000) }))).status, 413);
});
test('live configuration failure never silently returns demo', async () => {
  const previous = process.env.GOOGLE_MAPS_API_KEY;
  delete process.env.GOOGLE_MAPS_API_KEY;
  try {
    const response = await POST(request({ ...payload, mode: 'google' }));
    assert.equal(response.status, 503); assert.equal((await response.json()).source, undefined);
  } finally { if (previous !== undefined) process.env.GOOGLE_MAPS_API_KEY = previous; }
});
test('upstream errors do not leak keys or provider bodies', async () => {
  const previous = process.env.GOOGLE_MAPS_API_KEY, originalFetch = globalThis.fetch;
  process.env.GOOGLE_MAPS_API_KEY = 'test-secret-never-return';
  globalThis.fetch = async (_url, init) => {
    assert.equal(init?.cache, 'no-store');
    assert.equal((init?.headers as Record<string, string>)['X-Goog-Api-Key'], 'test-secret-never-return');
    return new Response('test-secret-never-return upstream internals', { status: 403 });
  };
  try {
    const response = await POST(request({ ...payload, mode: 'google' }));
    assert.equal(response.status, 502); assert.doesNotMatch(await response.text(), /test-secret|upstream internals/);
  } finally { globalThis.fetch = originalFetch; if (previous === undefined) delete process.env.GOOGLE_MAPS_API_KEY; else process.env.GOOGLE_MAPS_API_KEY = previous; }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleTransitland, type EndpointConfig } from './endpoint';
import { planTransitland, validateInput, type ProviderDependencies } from './provider';
import { normalizeTransitland } from './normalize';
import { reserveDurableAttempt } from './quota';
import { syntheticPlan } from './fixtures';

const now = Date.parse('2026-12-10T12:00:00Z');
const input = { originId: 'fort-washington', destinationId: 'chestnut-hill', departureTime: '2026-12-11T13:30:00Z', confirmLiveCall: true };
const config: EndpointConfig = { enabled: true, apiKey: 'synthetic-provider-key', operatorToken: 'synthetic-operator-token-32-characters', quotaConfigured: true };
function req(value: unknown = input, auth = true) {
  return new Request('https://example.test/api/transitland', { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${config.operatorToken}` } : {}) }, body: JSON.stringify(value) });
}
function harness(reserve: () => Promise<boolean> = async () => true, response: () => Response = () => Response.json(syntheticPlan)) {
  let calls = 0, reservations = 0;
  const dependencies: ProviderDependencies = { now: () => now,
    reserve: async () => { reservations++; return reserve(); },
    fetch: async (url, init) => {
      calls++;
      const target = new URL(String(url));
      assert.equal(target.origin, 'https://transit.land');
      assert.equal(target.pathname, '/api/v2/routing/otp/plan');
      assert.equal(target.searchParams.get('date'), '2026-12-11');
      assert.equal(target.searchParams.get('time'), '08:30:00');
      assert.equal(target.searchParams.get('useFallbackDates'), 'false');
      assert.equal(target.searchParams.get('maxItineraries'), '1');
      assert.doesNotMatch(target.href, /synthetic-provider-key|apikey/);
      assert.equal(new Headers(init?.headers).get('apikey'), config.apiKey);
      assert.equal(init?.redirect, 'error');
      assert.equal(init?.cache, 'no-store');
      assert.ok(init?.signal);
      assert.equal(reservations, 1);
      return response();
    },
  };
  return { dependencies, counts: () => ({ calls, reservations }) };
}

test('disabled, unconfigured, and unauthorized endpoints spend zero calls and reservations', async () => {
  for (const [overrides, auth, status] of [
    [{ enabled: false }, true, 503], [{ apiKey: undefined }, true, 503],
    [{ quotaConfigured: false }, true, 503], [{ operatorToken: 'short' }, true, 503], [{}, false, 401],
  ] as const) {
    const h = harness();
    assert.equal((await handleTransitland(req(input, auth), { ...config, ...overrides }, h.dependencies)).status, status);
    assert.deepEqual(h.counts(), { calls: 0, reservations: 0 });
  }
});

test('invalid, unconfirmed, oversized, and malformed input spends no quota', async () => {
  const h = harness();
  for (const value of [{ ...input, confirmLiveCall: false }, { ...input, extra: true },
    { ...input, originId: 'arbitrary' }, { ...input, destinationId: input.originId },
    { ...input, departureTime: '2026-02-30T13:30:00Z' }, { ...input, departureTime: '2027-12-11T13:30:00Z' }]) {
    assert.equal((await handleTransitland(req(value), config, h.dependencies)).status, 400);
  }
  assert.equal((await handleTransitland(req({ padding: 'x'.repeat(5000) }), config, h.dependencies)).status, 413);
  assert.deepEqual(h.counts(), { calls: 0, reservations: 0 });
});

test('one explicit request reserves once and fetches once, without guessing photo matches', async () => {
  const h = harness();
  const response = await handleTransitland(req(), config, h.dependencies);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control')!, /no-store/);
  const journey = await response.json();
  assert.equal(journey.source, 'transitland');
  assert.equal(journey.steps[1].boarding.matchStatus, 'unmatched');
  assert.equal(journey.steps[1].boarding.matchedStopId, undefined);
  assert.equal(journey.steps[1].routeLabel, 'Fixture 94');
  assert.deepEqual(h.counts(), { calls: 1, reservations: 1 });
});

test('exhausted or unavailable durable ledger fails closed before provider fetch', async () => {
  for (const reserve of [async () => false, async () => { throw new Error('private ledger failure'); }]) {
    const h = harness(reserve);
    const response = await handleTransitland(req(), config, h.dependencies);
    assert.ok([429, 503].includes(response.status));
    assert.doesNotMatch(await response.text(), /private ledger/);
    assert.deepEqual(h.counts(), { calls: 0, reservations: 1 });
  }
});

test('upstream rejection, timeout, redirect failure and malformed JSON never retry or leak internals', async () => {
  for (const response of [
    () => new Response('synthetic-provider-key private body', { status: 429 }),
    () => new Response('synthetic-provider-key private body', { status: 403 }),
    () => { throw new Error('synthetic-provider-key redirect or timeout'); },
    () => new Response('synthetic-provider-key invalid JSON'),
  ]) {
    const h = harness(undefined, response);
    const result = await handleTransitland(req(), config, h.dependencies);
    assert.equal(result.status, 502);
    assert.doesNotMatch(await result.text(), /synthetic-provider-key|private body/);
    assert.deepEqual(h.counts(), { calls: 1, reservations: 1 });
  }
});

test('normalizer rejects empty plans, unsupported legs, invalid coordinates and walking-only results', () => {
  for (const value of [{}, { plan: { itineraries: [] } }, { error: { message: 'private' } }]) {
    assert.throws(() => normalizeTransitland(value, 'A', 'B'));
  }
  const walkOnly = structuredClone(syntheticPlan);
  walkOnly.plan.itineraries[0].legs.pop();
  assert.throws(() => normalizeTransitland(walkOnly, 'A', 'B'));
  const invalid = structuredClone(syntheticPlan);
  invalid.plan.itineraries[0].legs[1].from.lat = 999;
  assert.throws(() => normalizeTransitland(invalid, 'A', 'B'));
  const unsupported = structuredClone(syntheticPlan);
  unsupported.plan.itineraries[0].legs[0].mode = 'CAR';
  assert.throws(() => normalizeTransitland(unsupported, 'A', 'B'));
});

test('origin timezone conversion handles summer and midnight, independent of host timezone', async () => {
  for (const [utc, date, time] of [['2026-07-02T01:30:00Z', '2026-07-01', '21:30:00'], ['2026-12-11T05:00:00Z', '2026-12-11', '00:00:00']]) {
    await planTransitland({ ...input, departureTime: utc }, config, {
      now: () => Date.parse(utc) - 1000, reserve: async () => true,
      fetch: async url => {
        const params = new URL(String(url)).searchParams;
        assert.equal(params.get('date'), date); assert.equal(params.get('time'), time);
        return Response.json(syntheticPlan);
      },
    });
  }
  assert.throws(() => validateInput({ ...input, departureTime: '2026-12-11T25:00:00Z' }, now));
});

test('durable RPC uses a single private POST and strictly requires a boolean response', async () => {
  const quota = { supabaseUrl: 'https://fixture.supabase.co', serviceRoleKey: 'synthetic-db-key', budgetId: 'fixture-budget' };
  for (const answer of ['true', 'false', '{}']) {
    let calls = 0;
    const operation = reserveDurableAttempt(quota, async (url, init) => {
      calls++; assert.equal(String(url), 'https://fixture.supabase.co/rest/v1/rpc/reserve_transitland_attempt');
      assert.equal(init?.method, 'POST'); assert.equal(init?.redirect, 'error');
      assert.deepEqual(JSON.parse(String(init?.body)), { p_budget_id: 'fixture-budget' });
      assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer synthetic-db-key');
      return new Response(answer);
    });
    if (answer === '{}') await assert.rejects(operation); else assert.equal(await operation, answer === 'true');
    assert.equal(calls, 1);
  }
});

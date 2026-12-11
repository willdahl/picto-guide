import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEMO_STOPS } from './stops';
import { demoRepository } from './demo';
import { validateUpload, validateMetadata, validateName, MAX_PHOTO_BYTES } from './validation';

test('seed IDs and coordinates match captured official SEPTA data', () => {
  const official = JSON.parse(readFileSync('supabase/evidence/route94-stops-2026-12-10.json', 'utf8')) as {stopid:string;lat:string;lng:string}[];
  for (const stop of DEMO_STOPS) {
    const record = official.find(row => row.stopid === stop.sourceStopId);
    assert.ok(record); assert.equal(stop.latitude, Number(record.lat)); assert.equal(stop.longitude, Number(record.lng));
    const schedule = JSON.parse(readFileSync(`supabase/evidence/stop${stop.sourceStopId}-2026-12-10.json`, 'utf8'));
    assert.ok(schedule['94'].some((row: {DirectionDesc:string}) => row.DirectionDesc === stop.headsign));
  }
});
test('search distinguishes Fort Washington directions and preserves route filter', async () => {
  assert.equal((await demoRepository.searchStops('Fort Washington', '94')).length, 2);
  assert.equal((await demoRepository.searchStops('Fort Washington', '95')).length, 0);
  assert.equal((await demoRepository.searchStops('27136'))[0].headsign, 'Chestnut Hill');
  assert.equal(await demoRepository.getStop('missing'), null);
});
test('rejects oversized, empty and spoofed uploads', async () => {
  const input = {stopId: DEMO_STOPS[0].id, caption:'', category:'landmark' as const};
  await assert.rejects(validateUpload({...input,file:new File([], 'empty.png',{type:'image/png'})}), /nonempty/);
  await assert.rejects(validateUpload({...input,file:new File(['not a png'], 'fake.png',{type:'image/png'})}), /contents/);
  await assert.rejects(validateUpload({...input,file:new File([new Uint8Array(MAX_PHOTO_BYTES+1)], 'large.jpg',{type:'image/jpeg'})}), /5 MB/);
  await validateUpload({...input,file:new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'signature.png',{type:'image/png'})});
});
test('validates public name, caption and capture date', () => {
  assert.equal(validateName('  Alex  '),'Alex');
  assert.throws(()=>validateName(' '));
  assert.throws(()=>validateMetadata({caption:'a'.repeat(501)}));
  assert.throws(()=>validateMetadata({capturedAt:'not-a-date'}));
  assert.throws(()=>validateMetadata({capturedAt:'2999-01-01'}));
});

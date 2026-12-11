import test from 'node:test';
import assert from 'node:assert/strict';
import { demoRepository } from './demo';
import { DEMO_STOPS } from './stops';
// Test-only IndexedDB implementation; never imported by the browser app.
import 'fake-indexeddb/auto';
test('IndexedDB persists blobs, edits, flags, removal, and enforces contributor ownership', async () => {
  const user = await demoRepository.signIn('Test contributor');
  const photo = await demoRepository.uploadPhoto({ stopId: DEMO_STOPS[0].id, caption: 'Board here', category:'boarding_point', file:new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'test.png', {type:'image/png'}) });
  assert.equal(photo.contributorId, user.id);
  assert.equal((await demoRepository.listPhotos(photo.stopId))[0].caption, 'Board here');
  await demoRepository.updatePhoto(photo.id, {caption:'Updated caption'});
  const database = await new Promise<IDBDatabase>((resolve,reject) => { const request=indexedDB.open('pictoguide-demo-v1'); request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error); });
  const stored = await new Promise<{blob:Blob;caption:string}>((resolve,reject) => { const request=database.transaction('photos').objectStore('photos').get(photo.id); request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error); });
  assert.equal(stored.caption, 'Updated caption'); assert.equal(stored.blob.size, 8);
  async function setIdentity(id:string) { await new Promise<void>((resolve,reject)=>{const tx=database.transaction('settings','readwrite');tx.objectStore('settings').put({id,displayName:'Another person'},'contributor');tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);}); }
  await setIdentity(crypto.randomUUID());
  await assert.rejects(demoRepository.updatePhoto(photo.id,{caption:'Unauthorized'}), /Only the contributor/);
  await assert.rejects(demoRepository.removePhoto(photo.id), /Only the contributor/);
  await demoRepository.flagPhoto(photo.id);
  assert.equal((await demoRepository.listPhotos()).length,0);
  await setIdentity(user.id);
  await demoRepository.removePhoto(photo.id);
  const removed = await new Promise<{blob:Blob;status:string}>(resolve=>{const request=database.transaction('photos').objectStore('photos').get(photo.id);request.onsuccess=()=>resolve(request.result);});
  assert.equal(removed.status,'removed');assert.equal(removed.blob.size,0);
  database.close();
});

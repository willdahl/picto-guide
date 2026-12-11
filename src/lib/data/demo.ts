import type { Contributor, Photo, StopRepository } from '@/contracts';
import { DEMO_STOPS } from './stops';
import { MAX_DEMO_BYTES, validateMetadata, validateName, validateUpload } from './validation';
type StoredPhoto = Omit<Photo, 'url'> & { blob: Blob };
let database: Promise<IDBDatabase> | undefined;
const urls = new Map<string, string>();
function db() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Demo persistence requires browser storage. Open this page in a browser with storage enabled.'));
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('pictoguide-demo-v1', 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('photos', { keyPath: 'id' }); request.result.createObjectStore('settings'); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(new Error('Browser storage could not be opened. Enable storage and try again.')); };
  });
  return database;
}
async function read<T>(store: string, key?: string): Promise<T> {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(store, 'readonly');
    const request = key === undefined ? tx.objectStore(store).getAll() : tx.objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
  });
}
async function write(store: string, value: unknown, key?: string) {
  const database = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = database.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(new Error('Browser storage is full or unavailable. Remove a demo photo or free space and retry.'));
  });
}
function expose(record: StoredPhoto): Photo {
  const { blob, ...photo } = record;
  let url = urls.get(photo.id);
  if (!url) { url = URL.createObjectURL(blob); urls.set(photo.id, url); }
  return { ...photo, url };
}
async function contributor() { return (await read<Contributor | undefined>('settings', 'contributor')) ?? null; }
async function owned(id: string) {
  const user = await contributor();
  const photo = await read<StoredPhoto | undefined>('photos', id);
  if (!user || !photo || photo.contributorId !== user.id) throw new Error('Only the contributor who uploaded this photo can change it.');
  if (photo.status === 'removed') throw new Error('This photo was removed.');
  return photo;
}
export const demoRepository: StopRepository = {
  mode: 'demo',
  async searchStops(query = '', routeId) {
    const q = query.trim().toLowerCase();
    return DEMO_STOPS.filter(s => (!routeId || s.routeId === routeId) && `${s.name} ${s.locality} ${s.sourceStopId} ${s.directionLabel}`.toLowerCase().includes(q)).map(s => ({...s}));
  },
  async getStop(id) { return DEMO_STOPS.find(s => s.id === id) ?? null; },
  async listPhotos(stopId) { return (await read<StoredPhoto[]>('photos')).filter(p => p.status === 'active' && (!stopId || p.stopId === stopId)).sort((a,b) => b.uploadedAt.localeCompare(a.uploadedAt)).map(expose); },
  getContributor: contributor,
  async signIn(displayName) {
    const existing = await contributor();
    const user = { id: existing?.id ?? crypto.randomUUID(), displayName: validateName(displayName) };
    await write('settings', user, 'contributor');
    return user;
  },
  async uploadPhoto(input) {
    await validateUpload(input);
    const user = await contributor();
    if (!user) throw new Error('Set your contributor name before uploading.');
    const stop = DEMO_STOPS.find(s => s.id === input.stopId);
    if (!stop) throw new Error('Stop not found.');
    const id = crypto.randomUUID();
    const record: StoredPhoto = { id, stopId: stop.id, storagePath: `demo/${user.id}/${id}`, blob: input.file, caption: input.caption.trim(), category: input.category, capturedAt: input.capturedAt || undefined, routeId: stop.routeId, headsign: stop.headsign, contributorId: user.id, contributorName: user.displayName, uploadedAt: new Date().toISOString(), status: 'active', isPlaceholder: false };
    const database = await db();
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction('photos', 'readwrite');
      const store = tx.objectStore('photos');
      const all = store.getAll();
      let overLimit = false;
      all.onsuccess = () => {
        const total = (all.result as StoredPhoto[]).reduce((sum,p) => sum + p.blob.size,0);
        if (total + input.file.size > MAX_DEMO_BYTES) { overLimit = true; tx.abort(); } else store.add(record);
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(new Error(overLimit ? 'Demo storage limit is 50 MB. Remove some photos before uploading more.' : 'Browser storage is full or unavailable. Free space and retry.'));
    });
    return expose(record);
  },
  async updatePhoto(id, input) { validateMetadata(input); const photo = await owned(id); const next = {...photo, ...input, caption: input.caption?.trim() ?? photo.caption}; await write('photos', next); return expose(next); },
  async removePhoto(id) {
    const photo = await owned(id);
    await write('photos', {...photo, status: 'removed', blob: new Blob()});
    const url = urls.get(id); if (url) URL.revokeObjectURL(url); urls.delete(id);
  },
  async flagPhoto(id) {
    if (!await contributor()) throw new Error('Set your contributor name before flagging.');
    const photo = await read<StoredPhoto | undefined>('photos', id);
    if (!photo || photo.status !== 'active') throw new Error('Photo not found.');
    await write('photos', {...photo, status: 'flagged'});
  },
};

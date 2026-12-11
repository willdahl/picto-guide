import type { Photo, Stop, StopRepository } from '@/contracts';
import { getSupabaseClient } from './client';
import { validateMetadata, validateName, validateUpload } from '../data/validation';
const bucket = 'stop-photos';
// Database views use contract casing so callers share the exact same interface.
async function photos(stopId?: string, id?: string): Promise<Photo[]> {
  const client = getSupabaseClient();
  let query = client.from('public_photos').select('*').order('uploadedAt', { ascending: false });
  if (stopId) query = query.eq('stopId', stopId);
  if (id) query = query.eq('id', id);
  const { data, error } = await query;
  if (error) throw error;
  return Promise.all((data ?? []).map(async row => {
    const { data: signed, error } = await client.storage.from(bucket).createSignedUrl(row.storagePath, 3600);
    if (error) throw error;
    return { ...row, url: signed.signedUrl, capturedAt: row.capturedAt ?? undefined } as Photo;
  }));
}
async function requireUser() {
  const { data, error } = await getSupabaseClient().auth.getUser();
  if (error || !data.user) throw new Error('Sign in as a contributor first.');
  return data.user;
}
export const supabaseRepository: StopRepository = {
  mode: 'supabase',
  async searchStops(query = '', routeId) {
    let request = getSupabaseClient().from('route_stop_details').select('*').order('sequence');
    if (routeId) request = request.eq('routeId', routeId);
    const { data, error } = await request;
    if (error) throw error;
    const q = query.trim().toLowerCase();
    return ((data ?? []) as Stop[]).filter(s => `${s.name} ${s.locality} ${s.sourceStopId} ${s.directionLabel}`.toLowerCase().includes(q));
  },
  async getStop(id) { const { data, error } = await getSupabaseClient().from('route_stop_details').select('*').eq('id', id).limit(1).maybeSingle(); if (error) throw error; return data as Stop | null; },
  listPhotos: photos,
  async getContributor() {
    const client = getSupabaseClient();
    const { data: auth, error: authError } = await client.auth.getSession();
    if (authError) throw authError;
    if (!auth.session) return null;
    const { data, error } = await client.from('profiles').select('id, display_name').eq('id', auth.session.user.id).maybeSingle();
    if (error) throw error;
    return data ? { id: data.id, displayName: data.display_name } : null;
  },
  async signIn(displayName) {
    const name = validateName(displayName);
    const client = getSupabaseClient();
    const { data: session, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session.session) { const { error } = await client.auth.signInAnonymously(); if (error) throw new Error(`Contributor sign-in failed. Enable anonymous sign-ins in Supabase Auth. ${error.message}`); }
    const user = await requireUser();
    const { error } = await client.from('profiles').upsert({ id: user.id, display_name: name });
    if (error) throw error;
    return { id: user.id, displayName: name };
  },
  async uploadPhoto(input) {
    await validateUpload(input);
    const user = await requireUser();
    const client = getSupabaseClient();
    const id = crypto.randomUUID();
    const ext = input.file.type === 'image/jpeg' ? 'jpg' : input.file.type === 'image/png' ? 'png' : 'webp';
    const path = `${user.id}/${id}.${ext}`;
    const { error: uploadError } = await client.storage.from(bucket).upload(path, input.file, { contentType: input.file.type, upsert: false });
    if (uploadError) throw uploadError;
    const { error } = await client.from('photos').insert({ id, stop_id: input.stopId, storage_path: path, caption: input.caption.trim(), category: input.category, captured_at: input.capturedAt || null });
    if (error) { await client.storage.from(bucket).remove([path]); throw error; }
    const photo = (await photos(undefined, id))[0];
    if (!photo) throw new Error('Photo saved but could not be loaded. Refresh to retry.');
    return photo;
  },
  async updatePhoto(id, input) {
    await requireUser(); validateMetadata(input);
    const changes: Record<string, unknown> = {};
    if (input.caption !== undefined) changes.caption = input.caption.trim();
    if (input.category !== undefined) changes.category = input.category;
    if (input.capturedAt !== undefined) changes.captured_at = input.capturedAt || null;
    const { data, error } = await getSupabaseClient().from('photos').update(changes).eq('id', id).select('id').single();
    if (error || !data) throw error ?? new Error('Photo not found or not owned by you.');
    const photo = (await photos(undefined, id))[0];
    if (!photo) throw new Error('Photo is hidden pending moderation.');
    return photo;
  },
  async removePhoto(id) {
    await requireUser();
    const client = getSupabaseClient();
    const { data, error } = await client.from('photos').update({ status: 'removed' }).eq('id', id).select('storage_path').single();
    if (error) throw error;
    const { error: storageError } = await client.storage.from(bucket).remove([data.storage_path]);
    if (storageError) throw new Error('Photo hidden, but file cleanup failed. Please retry removal.');
  },
  async flagPhoto(id) { await requireUser(); const { error } = await getSupabaseClient().rpc('flag_photo', { photo_id: id }); if (error) throw error; },
};

import type { UpdatePhotoInput, UploadPhotoInput } from '@/contracts';
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_DEMO_BYTES = 50 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export function validateMetadata(input: UpdatePhotoInput) {
  if (input.caption !== undefined && input.caption.length > 500) throw new Error('Caption must be 500 characters or fewer.');
  if (input.category !== undefined && !['boarding_point', 'landmark', 'entrance'].includes(input.category)) throw new Error('Choose a valid photo category.');
  if (input.capturedAt && (!Number.isFinite(Date.parse(input.capturedAt)) || Date.parse(input.capturedAt) > Date.now())) throw new Error('Capture date must be a valid date in the past.');
}
export async function validateUpload(input: UploadPhotoInput) {
  validateMetadata(input);
  if (!IMAGE_TYPES.includes(input.file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  if (!input.file.size || input.file.size > MAX_PHOTO_BYTES) throw new Error('Photos must be nonempty and no larger than 5 MB.');
  const bytes = new Uint8Array(await input.file.slice(0, 12).arrayBuffer());
  const valid = input.file.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : input.file.type === 'image/png' ? [137,80,78,71,13,10,26,10].every((b,i) => bytes[i] === b)
    : String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
  if (!valid) throw new Error('Image contents do not match its file type.');
}
export function validateName(name: string) {
  const clean = name.trim();
  if (!clean || clean.length > 80) throw new Error('Enter a public name of 1–80 characters.');
  return clean;
}

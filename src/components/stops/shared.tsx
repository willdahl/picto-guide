import { Camera, MapPin, Monitor } from 'lucide-react';
import type { PhotoCategory } from '@/contracts';
import styles from './stops.module.css';

export const categories: Record<PhotoCategory, string> = {
  boarding_point: 'Boarding point', landmark: 'Landmark', entrance: 'Entrance',
};

export function StorageNotice({ mode }: { mode: 'demo' | 'supabase' }) {
  return <div className={styles.storageNotice}><Monitor size={17} aria-hidden="true" /><span>{mode === 'demo'
    ? 'Browser-local demo · Your photos and contributor profile stay in this browser. They are not shared publicly.'
    : 'Shared photo library · Successfully uploaded contributions are visible to other riders.'}</span></div>;
}

export function StopArtwork({ compact = false }: { compact?: boolean }) {
  return <div className={`${styles.artwork} ${compact ? styles.compactArtwork : ''}`}>
    <div className={styles.artworkRoad} />
    <div className={styles.artworkStop}><MapPin size={29} aria-hidden="true" /><span>94</span></div>
    <span className={styles.artworkLabel}><Camera size={14} aria-hidden="true" /> Illustration · No stop photo yet</span>
  </div>;
}

export function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'PGRST205') {
    return 'The shared photo library is not ready yet. Database setup is incomplete; community photos and uploads are temporarily unavailable.';
  }
  return error instanceof Error ? error.message : 'Could not load the shared photo library. Please try again.';
}

export function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

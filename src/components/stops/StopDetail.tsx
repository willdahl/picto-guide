'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Camera, MapPin, Navigation } from 'lucide-react';
import type { Contributor, Photo, Stop } from '@/contracts';
import { getRepository } from '@/lib/data/repository';
import { DEMO_STOPS } from '@/lib/data/stops';
import { PhotoCard } from './PhotoCard';
import { PhotoUpload } from './PhotoUpload';
import { hasStopExample, StopExampleGuide } from './StopExampleGuide';
import { errorMessage, StopArtwork, StorageNotice } from './shared';
import styles from './stops.module.css';

export function StopDetail({ id }: { id: string }) {
  const repository = getRepository();
  const [stop, setStop] = useState<Stop | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [contributor, setContributor] = useState<Contributor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const refreshPhotos = useCallback(async () => { setPhotos(await repository.listPhotos(id)); }, [repository, id]);
  useEffect(() => {
    let active = true; setLoading(true); setError(''); setStop(null); setPhotos([]); setContributor(null);
    Promise.allSettled([repository.getStop(id), repository.listPhotos(id), repository.getContributor()])
      .then(([nextStop, nextPhotos, nextContributor]) => {
        if (!active) return;
        setStop(nextStop.status === 'fulfilled' ? nextStop.value : DEMO_STOPS.find(stop => stop.id === id) ?? null);
        if (nextPhotos.status === 'fulfilled') setPhotos(nextPhotos.value);
        if (nextContributor.status === 'fulfilled') setContributor(nextContributor.value);
        const failure = [nextStop, nextPhotos, nextContributor].find(result => result.status === 'rejected');
        if (failure?.status === 'rejected') setError(errorMessage(failure.reason));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [repository, id, attempt]);
  const visiblePhotos = photos.filter(photo => photo.status !== 'removed' && (photo.status === 'active' || photo.contributorId === contributor?.id));
  return <div className={`page-shell ${styles.page}`}><Link href="/stops" className={styles.backLink}><ArrowLeft size={16} aria-hidden="true" />All stops</Link><StorageNotice mode={repository.mode} />
    {error && <div className="notice" role="alert">{error} <button className="button secondary small" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    {loading ? <div className={styles.loading} role="status">Opening your stop guide…</div> : !stop && error ? null : !stop ? <div className="empty-state"><MapPin size={32} aria-hidden="true" /><h1>We couldn’t find that stop.</h1><p>Browse the guide to choose a Route 94 stop.</p><Link href="/stops" className="button">Browse stops</Link></div> : <>
      <header className={styles.detailHeading}><div className={styles.cardMeta}><span className="badge blue">SEPTA 94</span><span>{stop.locality}</span></div><h1 className="page-title">{stop.name}</h1><div className={styles.detailDirection}><Navigation size={20} aria-hidden="true" /><strong>Toward {stop.headsign}</strong><span>{stop.directionLabel}</span></div><p className={styles.stopId}>{stop.verified ? `SEPTA stop #${stop.sourceStopId}` : 'Demo stop · source identifier not yet verified'} · Check the destination sign before boarding.</p></header>
      <div className={styles.detailLayout}><section aria-label="Stop photos"><div className={styles.resultHeading}><h2>Your visual guide</h2><span>{visiblePhotos.filter(photo => !photo.isPlaceholder && photo.status === 'active').length} community photos</span></div>
        {hasStopExample(stop.id, stop.routeId, stop.headsign) && <StopExampleGuide stopId={id} />}
        {visiblePhotos.length === 0 ? hasStopExample(stop.id, stop.routeId, stop.headsign) ? null : <div className={styles.noPhotos}><StopArtwork /><div><h2>Be the first to put this stop in focus.</h2><p>No community photos yet. The illustration above does not depict this stop. Add a real photo of the boarding point to help someone find their way.</p><a className="button secondary" href="#contribute"><Camera size={17} aria-hidden="true" />Add the first photo</a></div></div> : <div className={styles.photoGrid}>{visiblePhotos.map(photo => <PhotoCard key={photo.id} photo={photo} own={photo.contributorId === contributor?.id} repository={repository} onChange={refreshPhotos} />)}</div>}
        <div className={styles.locationNote}><MapPin size={21} aria-hidden="true" /><div><h3>Get your bearings</h3><p>Photos are contributed by riders and may become outdated. Use street signs and the bus destination to confirm your stop.</p><a href={`https://www.google.com/maps/search/?api=1&query=${stop.latitude},${stop.longitude}`} target="_blank" rel="noreferrer">View location on map <ArrowUpRight size={14} aria-hidden="true" /></a></div></div>
      </section>{!error && <PhotoUpload stopId={id} contributor={contributor} repository={repository} onContributor={setContributor} onUpload={refreshPhotos} />}</div>
    </>}
  </div>;
}

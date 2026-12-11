'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Camera, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import type { Photo, Stop } from '@/contracts';
import { getRepository } from '@/lib/data/repository';
import { loadStopBrowser } from '@/lib/data/load-stop-browser';
import { StopArtwork, StorageNotice } from './shared';
import styles from './stops.module.css';

export function StopBrowser() {
  const [stops, setStops] = useState<Stop[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [photosUnavailable, setPhotosUnavailable] = useState(false);
  const repository = getRepository();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loadStopBrowser(repository)
      .then(result => {
        if (!active) return;
        setStops(result.stops);
        setPhotos(result.photos);
        setPhotosUnavailable(result.photosUnavailable);
        setError(result.usingLocalStops || result.photosUnavailable
          ? 'Showing available stop guides. The shared library is temporarily unavailable; community photo uploads are paused.' : '');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [repository, attempt]);

  const directions = [...new Set(stops.map(stop => stop.headsign))];
  const visible = useMemo(() => stops.filter(stop => {
    const text = `${stop.name} ${stop.locality} ${stop.sourceStopId} ${stop.headsign} ${stop.directionLabel}`.toLowerCase();
    return query.toLowerCase().trim().split(/\s+/).every(word => text.includes(word)) && (direction === 'all' || stop.headsign === direction);
  }), [stops, query, direction]);
  const realPhotos = photos.filter(photo => photo.status === 'active' && !photo.isPlaceholder);

  return <div className={`page-shell ${styles.page}`}>
    <StorageNotice mode={repository.mode} />
    <div className={styles.browserHeading}>
      <div><p className="eyebrow">THE ROUTE 94 FIELD GUIDE</p><h1 className="page-title">A familiar stop.<br />Before your first trip.</h1><p className="page-description">Find your boarding point, look for a landmark, and help the next rider know where to go.</p></div>
      <div className={styles.routeStamp}><span>SEPTA</span><strong>94</strong><span>Fort Washington ↔ Chestnut Hill</span></div>
    </div>
    <section className={styles.searchPanel} aria-label="Find a stop">
      <label className={styles.searchField}><Search size={21} aria-hidden="true" /><span className="sr-only">Search stops</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search stop, neighborhood, or stop ID" type="search" /></label>
      <label className={styles.directionField}><SlidersHorizontal size={17} aria-hidden="true" /><span className="sr-only">Travel direction</span><select value={direction} onChange={event => setDirection(event.target.value)}><option value="all">Both directions</option>{directions.map(value => <option key={value} value={value}>Toward {value}</option>)}</select></label>
    </section>
    <div className={styles.resultHeading}><h2>Explore the stops</h2><span aria-live="polite">{loading ? 'Loading stops…' : `${visible.length} ${visible.length === 1 ? 'stop' : 'stops'} · ${photosUnavailable ? 'community photos unavailable' : `${new Set(realPhotos.map(photo => photo.stopId)).size} with photos`}`}</span></div>
    {error && <div className="notice" role="alert">{error} <button className="button secondary small" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    {loading && <div className={styles.loading} role="status">Finding the stops along your route…</div>}
    {!loading && visible.length === 0 && <div className="empty-state"><Search size={32} aria-hidden="true" /><h3>No stops found</h3><p>Try a street name or choose both directions.</p><button className="button secondary" onClick={() => { setQuery(''); setDirection('all'); }}>Clear filters</button></div>}
    <div className={styles.stopGrid}>{!loading && visible.map(stop => {
      const stopPhotos = realPhotos.filter(photo => photo.stopId === stop.id);
      return <Link href={`/stops/${encodeURIComponent(stop.id)}`} key={stop.id} className={styles.stopCard}>
        {stopPhotos[0] ? <div className={styles.cardImage}><img src={stopPhotos[0].url} alt={stopPhotos[0].caption || `Community photo of ${stop.name}`} /></div> : <StopArtwork compact />}
        <div className={styles.stopCardBody}><div className={styles.cardMeta}><span className="badge blue">94</span><span><MapPin size={13} aria-hidden="true" /> {stop.locality}</span></div><h3>{stop.name}</h3><p className={styles.direction}>Toward {stop.headsign}</p><p className={styles.stopId}>{stop.directionLabel} · {stop.verified ? `Stop #${stop.sourceStopId}` : 'Demo stop · source unverified'}</p><div className={styles.cardFooter}><span><Camera size={16} aria-hidden="true" />{stopPhotos.length ? `${stopPhotos.length} ${stopPhotos.length === 1 ? 'photo' : 'photos'}` : photosUnavailable ? 'View stop guide' : 'Add the first photo'}</span><ArrowRight size={19} aria-hidden="true" /></div></div>
      </Link>;
    })}</div>
    <aside className={styles.tip}><Camera size={25} aria-hidden="true" /><div><h2>A small photo. A more confident trip.</h2><p>A clear view of the stop sign or a nearby landmark can make all the difference. Open a stop to contribute.</p></div></aside>
  </div>;
}

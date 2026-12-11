'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUpDown, BusFront, Camera, Footprints, MapPin, RefreshCw } from 'lucide-react';
import type { Journey, JourneyLocation, Photo } from '@/contracts';
import { getRepository } from '@/lib/data/repository';
import { CURATED_PLACES } from '@/lib/routing/places';
import { compatiblePhotos } from '@/lib/routing/matching';
import styles from './journey.module.css';
import { hasStopExample, StopExampleGuide } from '@/components/stops/StopExampleGuide';

function StopPhotos({ location, route, headsign }: { location?: JourneyLocation; route?: string; headsign?: string }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    if (!location?.matchedStopId || location.matchStatus !== 'confirmed') {
      setPhotos([]);
      setStatus('ready');
      return;
    }
    setPhotos([]);
    setStatus('loading');
    const id = location.matchedStopId;
    getRepository().listPhotos(id).then(items => { if (active) { setPhotos(compatiblePhotos(items, id, route, headsign)); setStatus('ready'); } }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [location?.matchedStopId, location?.matchStatus, route, headsign, refresh]);
  useEffect(() => { const update = () => setRefresh(v => v + 1); window.addEventListener('focus', update); return () => window.removeEventListener('focus', update); }, []);
  // Guard rendering too: effects run after a render when the journey changes.
  const confirmed = location?.matchStatus === 'confirmed' && !!location.matchedStopId;
  const visiblePhotos = confirmed ? compatiblePhotos(photos, location!.matchedStopId!, route, headsign) : [];
  const visibleStatus = confirmed ? status : 'ready';
  const showExample = confirmed && hasStopExample(location?.matchedStopId, route, headsign);
  return <section className={styles.photos} aria-label="Community stop photos">
    <div className={styles.photoHeading}><span><Camera size={15} aria-hidden="true" /> Community stop photos</span>{location?.matchedStopId && <button type="button" className={styles.refresh} onClick={() => setRefresh(v => v + 1)} aria-label="Refresh stop photos"><RefreshCw size={15} /></button>}</div>
    {showExample && <StopExampleGuide stopId={location?.matchedStopId} />}
    {visibleStatus === 'loading' ? <p className={styles.empty} role="status">Loading stop photos…</p> : visibleStatus === 'error' ? <p className={styles.empty} role="alert">{showExample ? 'Additional community photos could not be loaded. The example guide above is available.' : 'Photo guidance unavailable here: community photos could not be loaded. Use refresh to try again.'}</p> : visiblePhotos.length ? <div className={styles.photoGrid}>{visiblePhotos.map(photo => <figure key={photo.id} className={styles.photo}>
      {/* Repository URLs may be browser-local blob/data images or Supabase storage URLs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.url} alt={photo.caption || `${photo.category.replaceAll('_', ' ')} at ${location?.name}`} loading="lazy" />
      <figcaption><span className={styles.photoTag}>{photo.isPlaceholder ? 'Placeholder illustration' : photo.category.replaceAll('_', ' ')}</span><strong>{photo.caption || 'A view of this stop'}</strong><span>By {photo.contributorName} · Uploaded {new Date(photo.uploadedAt).toLocaleDateString()}</span>{photo.capturedAt && <span>Captured {new Date(photo.capturedAt).toLocaleDateString()}</span>}</figcaption>
    </figure>)}</div> : showExample ? null : <div className={styles.empty}><Camera size={25} aria-hidden="true" /><p>{location?.matchStatus === 'confirmed' ? 'A familiar view starts with one photo.' : location?.matchStatus === 'ambiguous' ? 'More than one stop could match. No photo has been guessed.' : 'This directional stop has not been confidently matched.'}</p><span>{location?.matchStatus === 'confirmed' ? 'No compatible community photos yet.' : 'Check the stop name and destination sign in person.'}</span></div>}
    {location?.matchStatus === 'confirmed' && location.matchedStopId && <Link className={styles.contribute} href={`/stops/${location.matchedStopId}`}>View stop & add a photo</Link>}
  </section>;
}

export default function JourneyPlanner() {
  const [origin, setOrigin] = useState<string>(CURATED_PLACES[0].id);
  const [destination, setDestination] = useState<string>(CURATED_PLACES[1].id);
  const [mode, setMode] = useState<'demo' | 'google'>('demo');
  const [departure, setDeparture] = useState('');
  const [journey, setJourney] = useState<Journey | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setJourney(null);
    try {
      const from = CURATED_PLACES.find(p => p.id === origin)!, to = CURATED_PLACES.find(p => p.id === destination)!;
      const response = await fetch('/api/directions', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ origin: { latitude: from.latitude, longitude: from.longitude }, destination: { latitude: to.latitude, longitude: to.longitude }, mode, ...(mode === 'google' && departure ? { departureTime: new Date(departure).toISOString() } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Directions are unavailable.');
      setJourney(data as Journey);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Directions are unavailable. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className={`page-shell ${styles.page}`}>
    <div className={styles.heading}><p className="eyebrow">YOUR ROUTE, A LITTLE MORE FAMILIAR</p><h1 className="page-title">See your way there.</h1><p className="page-description">Plan a ride. Recognize your stop. Community photos bring the Route 94 corridor into focus.</p></div>
    <div className={styles.layout}>
      <aside><form className={styles.planner} onSubmit={submit} aria-label="Plan a journey">
        <div className={styles.formTitle}><span className="badge blue">94</span><h2>Plan your journey</h2></div>
        <label className="field">From<select className="input" value={origin} onChange={e => { setOrigin(e.target.value); setJourney(null); }}>{CURATED_PLACES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button className={styles.swap} type="button" aria-label="Swap origin and destination" onClick={() => { setOrigin(destination); setDestination(origin); setJourney(null); }}><ArrowUpDown size={17} /> Swap direction</button>
        <label className="field">To<select className="input" value={destination} onChange={e => { setDestination(e.target.value); setJourney(null); }}>{CURATED_PLACES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <fieldset className={styles.mode}><legend>Journey source</legend><label><input type="radio" name="mode" value="demo" checked={mode === 'demo'} onChange={() => { setMode('demo'); setJourney(null); }} /><span><strong>Explore the demo</strong><small>Hand-authored · no live schedule</small></span></label><label><input type="radio" name="mode" value="google" checked={mode === 'google'} onChange={() => { setMode('google'); setJourney(null); }} /><span><strong>Live transit directions</strong><small>Requested from Google Maps</small></span></label></fieldset>
        {mode === 'google' && <label className="field">Departure <span className="muted">(your local time; blank = now)</span><input className="input" type="datetime-local" value={departure} onChange={e => { setDeparture(e.target.value); setJourney(null); }} /></label>}
        <button className={`button ${styles.submit}`} disabled={busy || origin === destination}>{busy ? 'Finding your journey…' : mode === 'demo' ? 'Explore demo journey' : 'Find transit journey'}</button>
        {origin === destination && <p role="status">Choose different starting and ending places.</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form><p className={styles.helper}><Camera size={19} aria-hidden="true" /> Photos are contributed by people who know the stop. They are visual cues, not a guarantee of current conditions.</p></aside>
      <section aria-label="Journey results" aria-busy={busy} className={styles.results}>
        {!journey ? <div className={styles.intro}><div className={styles.introIcon}><BusFront size={36} strokeWidth={1.5} /></div><span className="eyebrow">A MORE RECOGNIZABLE RIDE</span><h2>Know what to look for.</h2><p>Your journey pairs each boarding and alighting point with photos from the stop library.</p><div className={styles.preview}><span><MapPin size={20} /> Find your stop</span><span><Camera size={20} /> Recognize the place</span><span><BusFront size={20} /> Ride with context</span></div><p className={styles.introNote}>Start with the demo to explore without live-routing credentials.</p></div> : <>
          <header className={styles.resultHeading}><span className={`badge ${journey.source === 'demo' ? 'orange' : 'blue'}`}>{journey.source === 'demo' ? 'Hand-authored demo' : 'Live Google Maps result'}</span><h2>{journey.originName}<ArrowDown size={20} aria-label="to" />{journey.destinationName}</h2>{journey.duration && <p>{journey.duration} estimated journey</p>}</header>
          <div className={styles.warnings}>{journey.warnings.map(w => <p key={w}>{w}</p>)}</div>
          <ol className={styles.timeline}>{journey.steps.map((step, i) => <li key={step.id} className={styles.step}><span className={`${styles.marker} ${step.kind === 'transit' ? styles.transitMarker : ''}`}>{step.kind === 'transit' ? <BusFront size={20} /> : <Footprints size={19} />}</span><div className={styles.stepContent}>
            <div className={styles.stepMeta}><span>STEP {i + 1} · {step.kind === 'walk' ? 'WALK' : 'RIDE'}</span>{step.duration && <span>{step.duration}</span>}</div>
            <div className={styles.providerContent}><h3>{step.instruction}</h3>{step.kind === 'transit' && <div className={styles.routeInfo}><span className="badge blue">{step.routeLabel}</span>{step.headsign && <span>Toward {step.headsign}</span>}{step.stopCount !== undefined && <span>· {step.stopCount} stops</span>}</div>}{journey.source === 'google' && <span className={styles.attribution} translate="no">Google Maps</span>}</div>
            {step.kind === 'transit' && <div className={styles.stops}>{(['boarding', 'alighting'] as const).map(kind => <div key={kind} className={styles.stop}><div className={styles.stopTitle}><span className={styles.stopDot} /><div><p>{kind === 'boarding' ? 'BOARD HERE' : 'GET OFF HERE'}</p><h4>{step[kind]?.name ?? 'Stop details unavailable'}</h4>{journey.source === 'google' && <span className={styles.attribution} translate="no">Google Maps</span>}</div></div><StopPhotos location={step[kind]} route={step.routeLabel} headsign={step.headsign} /></div>)}</div>}
          </div></li>)}</ol>
          {journey.source === 'google' && <p className={styles.legal}>Google Maps content is subject to <a href="https://maps.google.com/help/terms_maps.html">Google’s terms</a> and <a href="https://policies.google.com/privacy">privacy policy</a>. Community photos are supplied separately by PictoGuide contributors.</p>}
        </>}
      </section>
    </div>
  </div>;
}

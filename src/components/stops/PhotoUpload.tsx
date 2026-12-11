'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Upload, UserRound } from 'lucide-react';
import type { Contributor, PhotoCategory, StopRepository } from '@/contracts';
import { categories, errorMessage } from './shared';
import styles from './stops.module.css';

export function PhotoUpload({ stopId, contributor, repository, onContributor, onUpload }: { stopId: string; contributor: Contributor | null; repository: StopRepository; onContributor: (value: Contributor) => void; onUpload: () => Promise<void> }) {
  const [displayName, setDisplayName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<PhotoCategory>('boarding_point');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function chooseFile(next: File | undefined) {
    setSuccess(''); setError('');
    if (!next) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) { setError('Choose a JPG, PNG, or WebP image.'); setFile(null); if (input.current) input.current.value = ''; return; }
    if (next.size > 5 * 1024 * 1024) { setError('That photo is too large. Choose an image under 5 MB.'); setFile(null); if (input.current) input.current.value = ''; return; }
    setFile(next);
  }
  return <aside className={styles.uploadPanel} id="contribute"><div className={styles.uploadHeading}><span><Camera size={22} aria-hidden="true" /></span><div><p className="eyebrow">PASS IT ON</p><h2>Add a little clarity.</h2></div></div><p>Show another rider exactly where to wait. A stop sign, entrance, or recognizable landmark is a great start.</p>
    {!contributor || editingName ? <form className={styles.form} onSubmit={async event => { event.preventDefault(); setBusy(true); setError(''); try { onContributor(await repository.signIn(displayName.trim())); setEditingName(false); await onUpload(); setSuccess(contributor ? 'Contributor name updated.' : 'You’re ready to add a photo.'); } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); } }}>
      <label className="field">Your contributor name<input className="input" autoComplete="nickname" maxLength={60} minLength={2} required value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="e.g. Alex R." /></label><p className={styles.helper}>This name appears with your photos. {repository.mode === 'demo' ? 'No password needed for this browser-local demo.' : 'An anonymous account is created for this browser; your name is public.'}</p><button className="button" disabled={busy || displayName.trim().length < 2}><UserRound size={17} aria-hidden="true" />{busy ? 'Saving…' : contributor ? 'Save contributor name' : 'Continue as contributor'}</button>{contributor && <button type="button" className="button secondary" onClick={() => setEditingName(false)}>Cancel</button>}
    </form> : <form className={styles.form} onSubmit={async event => { event.preventDefault(); if (!file) return; setBusy(true); setError(''); setSuccess(''); try { await repository.uploadPhoto({ stopId, file, caption: caption.trim(), category }); await onUpload(); setFile(null); setCaption(''); if (input.current) input.current.value = ''; setSuccess('Photo added! Thank you for helping the next rider.'); } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); } }}>
      <div className={styles.signedIn}><UserRound size={16} aria-hidden="true" />Contributing as <strong>{contributor.displayName}</strong><button type="button" className={styles.changeName} onClick={() => { setDisplayName(contributor.displayName); setEditingName(true); setError(''); setSuccess(''); }}>Change name</button></div>
      <label className={styles.filePicker}>{preview ? <img src={preview} alt="Preview of your selected stop photo" /> : <Upload size={27} aria-hidden="true" />}<strong>{file ? 'Choose a different photo' : 'Choose a photo'}</strong><span>JPG, PNG, or WebP · up to 5 MB</span><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => chooseFile(event.target.files?.[0])} /></label>
      <label className="field">What does it show?<select className="input" value={category} disabled={busy} onChange={event => setCategory(event.target.value as PhotoCategory)}>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="field">Help a rider recognize it<textarea className="input" placeholder="e.g. Look for the stop sign beside the station entrance." required maxLength={280} rows={3} disabled={busy} value={caption} onChange={event => setCaption(event.target.value)} /><span className={styles.helper}>{caption.length}/280 · Describe what the photo actually shows.</span></label>
      <p className={styles.helper}>Only add photos you have permission to share. Check that this is the correct side of the street for your direction.</p><button className="button" disabled={busy || !file || !caption.trim()}><Upload size={17} aria-hidden="true" />{busy ? 'Adding your photo…' : 'Add photo to this stop'}</button>
    </form>}
    {error && <p className={styles.error} role="alert">{error}</p>}{success && <p className={styles.success} role="status">{success}</p>}
  </aside>;
}

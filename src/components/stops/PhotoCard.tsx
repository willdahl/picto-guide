'use client';

import { useState } from 'react';
import { Flag, Pencil, Trash2, UserRound } from 'lucide-react';
import type { Photo, PhotoCategory, StopRepository } from '@/contracts';
import { categories, displayDate, errorMessage } from './shared';
import styles from './stops.module.css';

export function PhotoCard({ photo, own, repository, onChange }: { photo: Photo; own: boolean; repository: StopRepository; onChange: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [caption, setCaption] = useState(photo.caption);
  const [category, setCategory] = useState<PhotoCategory>(photo.category);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reported, setReported] = useState(false);
  async function perform(action: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await action(); await onChange(); setEditing(false); setConfirmRemove(false); }
    catch (error) { setError(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <article className={styles.photoCard}>
    <a href={photo.url} target="_blank" rel="noreferrer" className={styles.photoImage} aria-label={`Open full photo: ${photo.caption || categories[photo.category]}`}><img src={photo.url} alt={photo.caption || categories[photo.category]} /></a>
    <div className={styles.photoBody}><div className={styles.photoTags}><span className="badge">{categories[photo.category]}</span>{photo.isPlaceholder && <span className="badge orange">Placeholder artwork</span>}{photo.status === 'flagged' && <span className="badge orange">Flagged for review</span>}</div>
      {editing ? <form onSubmit={event => { event.preventDefault(); void perform(() => repository.updatePhoto(photo.id, { caption: caption.trim(), category })); }} className={styles.form}>
        <label className="field">Photo category<select className="input" value={category} onChange={event => setCategory(event.target.value as PhotoCategory)}>{Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="field">Caption<textarea className="input" maxLength={280} required value={caption} onChange={event => setCaption(event.target.value)} /></label>
        <div className={styles.actions}><button className="button small" disabled={busy || !caption.trim()}>Save changes</button><button type="button" className="button secondary small" disabled={busy} onClick={() => { setEditing(false); setCaption(photo.caption); setCategory(photo.category); }}>Cancel</button></div>
      </form> : <p className={styles.caption}>{photo.caption || 'No caption provided.'}</p>}
      <div className={styles.attribution}><UserRound size={15} aria-hidden="true" /><span>{photo.contributorName}{own ? ' (you)' : ''}<br /><span>Uploaded <time dateTime={photo.uploadedAt}>{displayDate(photo.uploadedAt)}</time></span>{photo.capturedAt && <><br /><span>Captured <time dateTime={photo.capturedAt}>{displayDate(photo.capturedAt)}</time></span></>}</span></div>
      {!editing && <div className={styles.photoActions}>{own ? <><button onClick={() => setEditing(true)} disabled={busy}><Pencil size={14} aria-hidden="true" />Edit</button><button onClick={() => setConfirmRemove(true)} disabled={busy}><Trash2 size={14} aria-hidden="true" />Remove</button></> : <button disabled={busy || reported || photo.status === 'flagged'} onClick={() => void perform(async () => { await repository.flagPhoto(photo.id); setReported(true); })}><Flag size={14} aria-hidden="true" />{reported || photo.status === 'flagged' ? 'Flagged for review' : 'Flag photo'}</button>}</div>}
      {confirmRemove && <div className={styles.confirmBox}><p>Remove this photo from the stop guide?</p><div className={styles.actions}><button className="button small" disabled={busy} onClick={() => void perform(() => repository.removePhoto(photo.id))}>Yes, remove</button><button className="button secondary small" disabled={busy} onClick={() => setConfirmRemove(false)}>Keep photo</button></div></div>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  </article>;
}

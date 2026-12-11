import Link from 'next/link';
import { Camera, MapPin, Route, ScanLine, BusFront, Footprints, ImagePlus, Check, Compass } from 'lucide-react';

export default function Home() {
  return <div className="home">
    <section className="hero page-shell">
      <div className="hero-copy">
        <div className="eyebrow"><span className="route-pill">94</span> YOUR NEXT STOP, A LITTLE CLEARER</div>
        <h1>Don’t just find<br />your stop.<br /><span>Recognize it.</span></h1>
        <p>Real photos. Familiar landmarks. Transit directions that show you what to look for, so you can get there with a little more confidence.</p>
        <div className="hero-actions"><Link className="button" href="/journey"><Route size={19} />Try a visual journey</Link><Link className="button secondary" href="/stops"><Camera size={19} />Add a stop photo</Link></div>
        <div className="hero-footnote"><MapPin size={15} />Fort Washington to Chestnut Hill · SEPTA Route 94</div>
      </div>
      <div className="hero-visual" aria-label="Illustrated preview of a visual transit guide. Not a photo of an actual stop.">
        <div className="visual-grid" />
        <div className="floating-label"><ScanLine size={17} />A familiar sight makes all the difference</div>
        <div className="preview-card">
          <div className="preview-top"><div className="preview-route"><span className="route-pill">94</span><div><strong>Next up: your boarding stop</strong><span>Toward Chestnut Hill</span></div></div><BusFront size={21} /></div>
          <div className="stop-illustration">
            <div className="illustration-sky" /><div className="illustration-building building-one"><i /><i /><i /><i /></div><div className="illustration-building building-two"><i /><i /><i /></div>
            <div className="illustration-tree tree-one" /><div className="illustration-tree tree-two" /><div className="illustration-sidewalk" />
            <div className="illustration-pole"><div className="illustration-sign"><BusFront size={23} /><strong>94</strong><span>BUS STOP</span></div></div>
            <div className="viewfinder"><span /><span /><span /><span /></div>
            <span className="illustration-caption">ILLUSTRATION · NOT A REAL STOP PHOTO</span>
          </div>
          <div className="preview-bottom"><span className="badge blue">BOARDING POINT</span><h2>“Oh, that’s where I wait.”</h2><p>A photo of the right place, right when you need it.</p><div className="preview-credit"><Camera size={15} />Your community’s photos go here</div></div>
        </div>
        <div className="floating-note"><span><Check size={16} /></span>Less second-guessing.<br /><strong>More getting there.</strong></div>
      </div>
    </section>
    <section className="corridor-strip"><div className="page-shell corridor-inner"><div><span className="eyebrow">OUR FIRST FIELD GUIDE</span><h2>One route. A clearer journey.</h2></div><div className="corridor-line"><span><i />Fort Washington</span><div className="track"><span className="route-pill">94</span></div><span><i />Chestnut Hill</span></div></div></section>
    <section className="page-shell how-section"><div className="section-intro"><span className="eyebrow">SMALL DETAILS. BIG DIFFERENCE.</span><h2>The last few feet<br />shouldn’t be the hardest.</h2><p>Street names get you close. A picture helps you know you’re in the right place.</p></div><div className="feature-list">
      <article><span className="feature-icon"><Footprints size={24} /></span><div><h3>See your journey, step by step</h3><p>Find boarding points and arrival stops alongside your transit instructions.</p></div></article>
      <article><span className="feature-icon"><Compass size={24} /></span><div><h3>The right stop. The right direction.</h3><p>Browse by stop and check the destination before heading to the curb.</p></div></article>
      <article><span className="feature-icon"><ImagePlus size={24} /></span><div><h3>Leave a little clarity for the next rider</h3><p>Add a photo, a useful landmark, or a note. Every contribution makes the guide better.</p></div></article>
    </div></section>
    <section className="page-shell"><div className="community-banner"><div><span className="eyebrow">BUILT ONE STOP AT A TIME</span><h2>You know the stop.<br />Help someone else find it.</h2><p>A quick photo can turn an unfamiliar corner into a recognizable place.</p></div><Link href="/stops" className="button"><Camera size={19} />Explore & contribute</Link></div></section>
  </div>;
}

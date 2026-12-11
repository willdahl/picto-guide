import Image from 'next/image';
import styles from './stop-example.module.css';

export function hasStopExample(stopId?: string, route?: string, headsign?: string) {
  return (stopId === '94000000-0000-4000-8000-000000027136' || stopId === '94000000-0000-4000-8000-000000021222') && route === '94' && headsign === 'Chestnut Hill';
}

export function StopExampleGuide({ stopId }: { stopId?: string }) {
  if (stopId === '94000000-0000-4000-8000-000000021222') return <section className={styles.guide} aria-label="Chestnut Hill Loop arrival reference">
    <figure>
      <Image src="/stop-examples/chestnut-hill-loop.png" alt="Chestnut Hill Loop reference screenshot showing the brick shelter, SEPTA buses, overhead wires, and loop entrance; original photo credited to jacorbett1970, February 2024." width={2156} height={1612} sizes="(max-width: 700px) 100vw, 650px" className={styles.photo} />
      <figcaption><strong>Recognize Chestnut Hill Loop</strong><p>Look for the brick shelter, overhead wires, and SEPTA loop entrance shown in this reference image.</p><p>This is a view of the destination area, not verification of an exact bus door or alighting position.</p></figcaption>
    </figure>
    <section className={styles.issues} aria-label="Common Issues">
      <h3>Common Issues</h3>
      <h4>Your arrival stop may be outside the loop</h4>
      <p>Our tested Transitland journey gets off at Bethlehem Pk &amp; Summit St, then walks to Chestnut Hill Loop. Follow the stop named in your journey; do not assume every Route 94 trip lets you off inside the loop.</p>
    </section>
    <p className={styles.credit}>Screenshot supplied by the PictoGuide creator · Original photo credit shown: jacorbett1970 · Photo date shown: February 2024 · Google Maps. Added to this example December 10, 2026; current conditions have not been verified.</p>
  </section>;
  return <section className={styles.guide} aria-label="Fort Washington boarding photo and common issues">
    <figure>
      <Image src="/stop-examples/fort-washington-board-here.jpg" alt="Contributor-identified roadside boarding point for Route 94 toward Chestnut Hill at Bethlehem Pike and Station Avenue." width={4284} height={5712} sizes="(max-width: 700px) 100vw, 650px" className={styles.photo} />
      <figcaption><strong>Board here</strong><p>Route 94 toward Chestnut Hill · Bethlehem Pk &amp; Station Av</p><p>Use this roadside boarding point, as identified by the contributor. Check the bus’s route number and destination sign.</p></figcaption>
    </figure>
    <section className={styles.issues} aria-label="Common Issues">
      <h3>Common Issues</h3>
      <h4>Confusing the station with the boarding stop</h4>
      <p>The station area across the street can look like the right place—even when a SEPTA bus is there. For this direction, use the roadside stop pictured above.</p>
      <figure>
        <video controls playsInline preload="none" poster="/stop-examples/fort-washington-station-poster.jpg" aria-label="Contributor video showing the station area across the street">
          <source src="/stop-examples/fort-washington-station.mp4" type="video/mp4" />
          Your browser cannot play this video. <a href="/stop-examples/fort-washington-station.mp4">Open the station video</a>.
        </video>
        <figcaption><strong>Not here for this direction</strong><p>Video: the nearby station area, not the boarding location identified for this Route 94 journey.</p></figcaption>
      </figure>
      <details><summary>Video description</summary><p>A SEPTA bus is in the station’s paved circulation area, near parked cars, platform structures, and overhead railway wires. This shows the nearby location that caused confusion; use the roadside photo above to identify the intended boarding point.</p></details>
    </section>
    <p className={styles.credit}>Example photo and video supplied by the PictoGuide creator · Added December 10, 2026. Capture date unknown; location guidance is based on the contributor’s account.</p>
  </section>;
}

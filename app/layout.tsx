import type { Metadata } from 'next';
import Link from 'next/link';
import { Aperture, Code2 } from 'lucide-react';
import { Navigation } from '@/components/navigation';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'PictoGuide · See your stop', template: '%s · PictoGuide' },
  description: 'A little less guessing. A lot more getting there. Visual transit guides for SEPTA Route 94.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body>
    <a href="#main" className="skip-link">Skip to content</a>
    <header className="site-header"><div className="header-inner">
      <Link href="/" className="brand" aria-label="PictoGuide home"><span className="brand-symbol"><Aperture size={24} strokeWidth={2.2} /></span>Picto<span className="brand-light">Guide</span><span className="beta-label">FIELD NOTES</span></Link>
      <Navigation />
    </div></header>
    <main id="main">{children}</main>
    <footer className="site-footer"><div><span className="footer-brand">A clearer way to get there.</span><span>Starting with SEPTA Route 94, Philadelphia & suburbs.</span></div><div className="footer-links"><Link href="/about">About & privacy</Link><a href="https://github.com/willdahl/picto-guide" target="_blank" rel="noreferrer"><Code2 size={16} /> Built in the open</a></div></footer>
  </body></html>;
}

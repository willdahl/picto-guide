'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Route, MapPin } from 'lucide-react';

export function Navigation() {
  const path = usePathname();
  return <nav className="main-nav" aria-label="Main navigation">
    <Link href="/journey" aria-current={path.startsWith('/journey') ? 'page' : undefined}><Route size={17} />Plan a journey</Link>
    <Link href="/stops" aria-current={path.startsWith('/stops') ? 'page' : undefined}><MapPin size={17} />Explore stops</Link>
  </nav>;
}

import Link from 'next/link';
export default function NotFound() { return <div className="page-shell empty-state"><h1 className="page-title">A little off route.</h1><p>We couldn’t find that page. Let’s get you back to the guide.</p><Link href="/stops" className="button">Explore stops</Link></div>; }

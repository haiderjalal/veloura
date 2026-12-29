import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer>
      <div>
        <Link className="brand" href="/">veloura<span>.</span></Link>
        <p>Wellness, with intention.</p>
      </div>
      <nav aria-label="Footer">
        <Link href="/#experiences">Experiences</Link>
        <Link href="/studio">List your studio</Link>
        <Link href="/conduct">Code of conduct</Link>
      </nav>
      <small>© {new Date().getFullYear()} Veloura. Professional wellness services only.</small>
    </footer>
  );
}

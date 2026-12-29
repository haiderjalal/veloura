import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="subpage">
      <div className="panel authPanel">
        <h1>Page not found.</h1>
        <p>The page you were looking for isn’t here.</p>
        <Link className="primary" href="/">Back to home</Link>
      </div>
    </main>
  );
}

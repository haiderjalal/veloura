"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="subpage">
      <div className="panel authPanel">
        <h1>Something went wrong.</h1>
        <p>Please try again in a moment.</p>
        <button className="primary" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}

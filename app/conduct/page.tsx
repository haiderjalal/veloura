import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Code of conduct', description: 'Standards for studios and guests on Veloura.' };

export default function Conduct() {
  return (
    <main className="subpage">
      <article className="panel prose">
        <p className="eyebrow">Our standards</p>
        <h1>Code of conduct.</h1>
        <h2>Professional services only</h2>
        <p>Veloura lists spa, massage, medical spa and wellness treatments. Sexual or escort services, and any suggestion of them, are prohibited. Studios and guests who break this rule are removed.</p>
        <h2>Studios</h2>
        <p>Hold the licences your treatments require, employ adults only who work freely, and describe services honestly. Medical treatments must be delivered by suitably qualified practitioners.</p>
        <h2>Guests</h2>
        <p>Treat staff with respect. A therapist may end an appointment at any time if they feel unsafe.</p>
        <h2>Concerns</h2>
        <p>If you believe someone is being harmed, coerced or exploited, contact the police or local emergency services immediately.</p>
      </article>
    </main>
  );
}

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock3, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { CategoryTiles } from '@/components/category-tiles';
import { ServiceExplorer } from '@/components/service-explorer';
import { IMAGES } from '@/lib/content';

const RITUALS = ['Warm stone', 'Aromatherapy', 'Hydrating facials', 'Steam & soak', 'Deep tissue', 'Skin renewal', 'Candlelit calm'];

const STEPS = [
  { title: 'Explore', text: 'Choose a verified studio and the treatment that calls to you.' },
  { title: 'Reserve', text: 'Pick your therapist and an open time.' },
  { title: 'Confirm', text: 'Send your payment proof and receive confirmation.' },
];

const FAQS = [
  { q: 'How are studios verified?', a: 'An administrator reviews each studio before its services appear publicly.' },
  { q: 'When is my appointment confirmed?', a: 'After your payment proof has been reviewed and approved. Your bookings page shows the current status.' },
  { q: 'Can I cancel?', a: 'You can cancel from your bookings page before you have submitted payment. After that, please contact the studio.' },
  { q: 'What kind of services are listed?', a: 'Professional spa, massage, medical spa and wellness treatments only. Sexual services are not permitted.' },
];

export default function Home() {
  return (
    <main>
      <section className="hero">
        <Image className="heroImage" src={IMAGES.hero} alt="" fill priority sizes="100vw" />
        <div className="heroShade" />
        <div className="glow glowOne" /><div className="glow glowTwo" />
        <div className="heroContent">
          <p className="eyebrow"><Sparkles size={14} /> Slow down. Sink in.</p>
          <h1>Surrender to<br /><i>pure stillness.</i></h1>
          <p className="lead">Candlelight, warm oil, quiet rooms. Discover verified spas, massage studios and medical spas, and reserve an hour that is entirely yours.</p>
          <div className="heroActions">
            <a className="primary" href="#experiences">Find your ritual <ArrowUpRight size={17} /></a>
            <Link className="ghost" href="/studio">List your studio</Link>
          </div>
          <p className="heroNote"><ShieldCheck size={16} /> Verified studios · Clear pricing · Private bookings</p>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div>{[...RITUALS, ...RITUALS].map((r, i) => <span key={i}>{r}</span>)}</div>
      </div>

      <section className="section">
        <div className="sectionHead">
          <p className="eyebrow">Choose your mood</p>
          <h2>What does your body <i>ask for?</i></h2>
        </div>
        <CategoryTiles />
      </section>

      <section className="section" id="experiences">
        <div className="sectionHead">
          <p className="eyebrow">The Veloura edit</p>
          <h2>Experiences to <i>melt into.</i></h2>
        </div>
        <ServiceExplorer />
      </section>

      <section className="editorial">
        <div className="editorialImage"><Image src={IMAGES.ritual} alt="A back massage in a softly lit treatment room" fill sizes="(max-width: 760px) 100vw, 50vw" /></div>
        <div className="editorialText">
          <p className="eyebrow">The art of unwinding</p>
          <h2>Every sense,<br /><i>softened.</i></h2>
          <p>The first breath of warm, scented air. The weight leaving your shoulders. Time that moves differently.</p>
          <ol className="steps">
            {STEPS.map((s, i) => <li key={s.title}><b>0{i + 1}</b><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}
          </ol>
        </div>
      </section>

      <section className="section trustGrid">
        <div><ShieldCheck /><h3>Verified studios</h3><p>Businesses are reviewed before their services appear on the platform.</p></div>
        <div><Clock3 /><h3>Real availability</h3><p>Reserve open time slots published by the studio itself.</p></div>
        <div><Lock /><h3>Private by design</h3><p>Personal accounts and restricted access to your payment documents.</p></div>
      </section>

      <section className="section faq">
        <div className="sectionHead"><p className="eyebrow">Good to know</p><h2>Before you <i>arrive.</i></h2></div>
        <div>{FAQS.map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </section>

      <section className="cta">
        <Image src={IMAGES.cta} alt="" fill sizes="100vw" />
        <div>
          <h2>Tonight belongs<br /><i>to you.</i></h2>
          <a className="primary" href="#experiences">Reserve your time <ArrowUpRight size={17} /></a>
        </div>
      </section>
    </main>
  );
}

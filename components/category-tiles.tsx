"use client";
import Image from 'next/image';
import { CATEGORIES } from '@/lib/content';

export function CategoryTiles() {
  return (
    <div className="tiles">
      {CATEGORIES.map(c => (
        <a key={c.id} className="tile" href="#experiences" onClick={() => window.dispatchEvent(new CustomEvent('veloura:category', { detail: c.id }))}>
          <Image src={c.image} alt="" fill sizes="(max-width: 760px) 70vw, 20vw" />
          <span><b>{c.label}</b><small>{c.blurb}</small></span>
        </a>
      ))}
    </div>
  );
}

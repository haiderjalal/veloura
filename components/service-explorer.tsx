"use client";
import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock3, MapPin, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { CATEGORIES, SAMPLE_SERVICES, categoryOf } from '@/lib/content';
import { formatPkr } from '@/lib/format';
import type { Category, Service } from '@/lib/types';

type Sort = 'featured' | 'price_low' | 'price_high';

export function ServiceExplorer() {
  const [services, setServices] = useState<Service[]>(supabase ? [] : SAMPLE_SERVICES);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(supabase ? 'loading' : 'ready');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('featured');

  useEffect(() => {
    if (!supabase) return;
    supabase.from('wellness_services')
      .select('id,name,description,duration_minutes,price_pkr,studio_id,category,studios!inner(name,address,verified)')
      .eq('active', true).eq('studios.verified', true)
      .then(({ data, error }) => {
        if (error) return setStatus('error');
        setServices(data as unknown as Service[]);
        setStatus('ready');
      });
  }, []);

  // The category tiles above the list link here with ?category=…#experiences
  useEffect(() => {
    const select = (event: Event) => setCategory((event as CustomEvent<Category>).detail);
    window.addEventListener('veloura:category', select);
    return () => window.removeEventListener('veloura:category', select);
  }, []);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = services.filter(s =>
      (category === 'all' || s.category === category) &&
      (!term || [s.name, s.description, s.studios?.name, s.studios?.address].some(v => v?.toLowerCase().includes(term))));
    if (sort === 'featured') return matches;
    return [...matches].sort((a, b) => sort === 'price_low' ? a.price_pkr - b.price_pkr : b.price_pkr - a.price_pkr);
  }, [services, category, query, sort]);

  return (
    <>
      <div className="filters">
        <div className="chips" role="group" aria-label="Filter by category">
          {[{ id: 'all' as const, label: 'All' }, ...CATEGORIES].map(c => (
            <button key={c.id} className="chip" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</button>
          ))}
        </div>
        <div className="filterInputs">
          <label className="searchBox">
            <Search size={15} />
            <span className="srOnly">Search by treatment, studio or area</span>
            <input type="search" placeholder="Treatment, studio or area" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value as Sort)}>
            <option value="featured">Featured</option>
            <option value="price_low">Price: low to high</option>
            <option value="price_high">Price: high to low</option>
          </select>
        </div>
      </div>

      {!supabase && <p className="liveNote">Preview listings — connect Supabase to load live services.</p>}
      {status === 'loading' && <div className="cards" aria-busy="true">{[0, 1, 2].map(i => <div key={i} className="skeleton" />)}</div>}
      {status === 'error' && <p className="emptyState" role="alert">We couldn’t load services just now. Please refresh the page.</p>}
      {status === 'ready' && !visible.length && <p className="emptyState">Nothing matches yet. Try another category or a broader search.</p>}

      {status === 'ready' && visible.length > 0 && (
        <div className="cards">
          {visible.map(s => (
            <article className="service" key={s.id}>
              <div className="serviceImage">
                <Image src={categoryOf(s.category).image} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" />
                <span className="badge">{categoryOf(s.category).label}</span>
                <span className="price">{formatPkr(s.price_pkr)}</span>
              </div>
              <div className="serviceInfo">
                <span className="type">{s.studios?.name ?? 'Verified studio'}</span>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <div className="meta">
                  <span><Clock3 size={13} /> {s.duration_minutes} min</span>
                  {s.studios?.address && <span><MapPin size={13} /> {s.studios.address}</span>}
                </div>
                <Link className="cardLink" href={`/book?service=${s.id}`} aria-label={`Book ${s.name}`}>Reserve <ArrowUpRight size={16} /></Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

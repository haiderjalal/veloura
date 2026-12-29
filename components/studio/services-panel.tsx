"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CATEGORIES, categoryOf } from '@/lib/content';
import { formatPkr } from '@/lib/format';
import type { Category, Service } from '@/lib/types';

interface Props { studioId: string; services: (Service & { active: boolean })[]; onChange: () => void; onError: (msg: string) => void }

export function ServicesPanel({ studioId, services, onChange, onError }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('massage');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('60');

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.from('wellness_services')
      .insert({ studio_id: studioId, name, description: description || null, category, price_pkr: Number(price), duration_minutes: Number(duration) });
    if (error) return onError('The service could not be added.');
    setName(''); setDescription(''); setPrice('');
    onError('');
    onChange();
  }

  async function toggle(id: string, active: boolean) {
    if (!supabase) return;
    const { error } = await supabase.from('wellness_services').update({ active }).eq('id', id);
    if (error) return onError('The service could not be updated.');
    onChange();
  }

  return (
    <>
      <form className="panel formPanel" onSubmit={add}>
        <h2>Add a service</h2>
        <label>Service name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Description<textarea maxLength={500} value={description} onChange={e => setDescription(e.target.value)} /></label>
        <div className="formGrid">
          <label>Category
            <select value={category} onChange={e => setCategory(e.target.value as Category)}>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label>Duration
            <select value={duration} onChange={e => setDuration(e.target.value)}>
              {[30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </label>
          <label>Price (PKR)<input type="number" min="0" required value={price} onChange={e => setPrice(e.target.value)} /></label>
        </div>
        <button className="primary">Add service</button>
      </form>
      <div className="panel formPanel">
        <h2>Your services</h2>
        {services.map(s => (
          <p className="simpleRow" key={s.id}>
            <span>{s.name} · {categoryOf(s.category).label} · {s.duration_minutes} min · {formatPkr(s.price_pkr)}</span>
            <button className="smallAction" onClick={() => toggle(s.id, !s.active)}>{s.active ? 'Hide' : 'Publish'}</button>
          </p>
        ))}
        {!services.length && <p className="muted">No services added yet.</p>}
      </div>
    </>
  );
}

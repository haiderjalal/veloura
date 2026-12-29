"use client";
import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formatDay, formatPkr, formatTime } from '@/lib/format';
import type { Service } from '@/lib/types';

interface Slot { id: string; staff_id: string; starts_at: string; ends_at: string }
interface Therapist { id: string; display_name: string; professional_bio: string | null }

function BookingForm() {
  const id = useSearchParams().get('service') ?? '';
  const router = useRouter();
  const [service, setService] = useState<Service | null>(null);
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [therapist, setTherapist] = useState('');
  const [slot, setSlot] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('Loading service…');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return setMsg('Connect Supabase before creating a booking.');
    const { data, error } = await supabase.from('wellness_services')
      .select('id,name,description,duration_minutes,price_pkr,studio_id,category')
      .eq('id', id).eq('active', true).single();
    if (error || !data) return setMsg('Service not found.');
    const found = data as Service;
    setService(found);

    const { data: links } = await supabase.from('staff_services')
      .select('staff_profiles!inner(id,display_name,professional_bio,active)')
      .eq('service_id', id).eq('staff_profiles.active', true);
    const team = ((links ?? []) as unknown as { staff_profiles: Therapist }[]).map(l => l.staff_profiles);
    setTherapists(team);

    let open: Slot[] = [];
    if (team.length) {
      const { data: available } = await supabase.from('availability_slots')
        .select('id,staff_id,starts_at,ends_at')
        .in('staff_id', team.map(t => t.id)).eq('is_available', true)
        .gte('starts_at', new Date().toISOString()).order('starts_at').limit(200);
      // Only offer times long enough for this treatment
      open = (available ?? []).filter(s => Date.parse(s.ends_at) - Date.parse(s.starts_at) >= found.duration_minutes * 60_000);
    }
    setSlots(open);
    setMsg(open.length ? '' : 'No open times yet. Please check back soon.');
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !service || !slot) return;
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push(`/login?next=${encodeURIComponent(`/book?service=${service.id}`)}`);
    const { data, error } = await supabase.rpc('request_wellness_booking', { p_service_id: service.id, p_slot_id: slot, p_customer_note: note });
    setBusy(false);
    if (!error) return router.push(`/dashboard?booking=${data}`);
    setSlot('');
    await load();
    setMsg(error.message);
  }

  const shown = slots.filter(s => !therapist || s.staff_id === therapist);
  const days = [...new Set(shown.map(s => formatDay(s.starts_at)))];
  const nameOf = (staffId: string) => therapists.find(t => t.id === staffId)?.display_name;

  return (
    <main className="subpage">
      <div className="panel authPanel">
        <p className="eyebrow">Appointment request</p>
        <h1>Reserve your time.</h1>
        {service && (
          <>
            <h2>{service.name}</h2>
            <p>{service.duration_minutes} minutes · {formatPkr(service.price_pkr)}</p>
          </>
        )}
        {msg && <p className="notice" role="status">{msg}</p>}
        {service && slots.length > 0 && (
          <form onSubmit={submit}>
            {therapists.length > 1 && (
              <label>Therapist
                <select value={therapist} onChange={e => { setTherapist(e.target.value); setSlot(''); }}>
                  <option value="">Anyone available</option>
                  {therapists.map(t => <option key={t.id} value={t.id}>{t.display_name}</option>)}
                </select>
              </label>
            )}
            {days.map(day => (
              <fieldset className="slotDay" key={day}>
                <legend>{day}</legend>
                <div className="slotGrid">
                  {shown.filter(s => formatDay(s.starts_at) === day).map(s => (
                    <button type="button" key={s.id} className="chip" aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>
                      <span>{formatTime(s.starts_at)}</span><small>{nameOf(s.staff_id)}</small>
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <label>Note for the studio (optional)
              <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={500} />
            </label>
            <button className="primary full" disabled={busy || !slot}>{busy ? 'Submitting…' : 'Request appointment'}</button>
          </form>
        )}
        <p className="muted">Your request is subject to studio confirmation. Do not enter sensitive medical information here.</p>
        <Link href="/#experiences">← Back to experiences</Link>
      </div>
    </main>
  );
}

export default function BookPage() {
  return <Suspense fallback={<main className="subpage">Loading…</main>}><BookingForm /></Suspense>;
}

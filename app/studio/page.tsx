"use client";
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ServicesPanel } from '@/components/studio/services-panel';
import { TeamPanel } from '@/components/studio/team-panel';
import { AvailabilityPanel } from '@/components/studio/availability-panel';
import { BookingsPanel } from '@/components/studio/bookings-panel';
import type { Service, Staff, Studio } from '@/lib/types';

const TABS = ['Bookings', 'Services', 'Team', 'Availability'] as const;

export default function StudioPortal() {
  const router = useRouter();
  const [studio, setStudio] = useState<Studio | null>(null);
  const [services, setServices] = useState<(Service & { active: boolean })[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Bookings');
  const [ready, setReady] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return setMsg('Connect Supabase to use the studio portal.');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace('/login?next=/studio');
    const { data, error } = await supabase.from('studios').select('id,name,address,description,verified').eq('owner_id', user.id).limit(1).maybeSingle();
    if (error) return setMsg('Your studio could not be loaded.');
    setStudio(data);
    if (data) {
      const [serviceResult, staffResult] = await Promise.all([
        supabase.from('wellness_services').select('id,name,description,duration_minutes,price_pkr,studio_id,category,active').eq('studio_id', data.id).order('created_at'),
        supabase.from('staff_profiles').select('id,display_name,professional_bio,active,staff_services(service_id)').eq('studio_id', data.id).order('created_at'),
      ]);
      if (serviceResult.error || staffResult.error) return setMsg('Some studio details could not be loaded.');
      setServices(serviceResult.data as (Service & { active: boolean })[]);
      setStaff(staffResult.data as Staff[]);
    }
    setReady(true);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function register(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login?next=/studio');
    const { error } = await supabase.from('studios').insert({ owner_id: user.id, name, address, description });
    if (error) return setMsg('Your application could not be submitted.');
    setMsg('Application submitted. Your studio appears publicly after verification.');
    load();
  }

  return (
    <main className="subpage">
      <div className="pageHead">
        <p className="eyebrow">Partner portal</p>
        <h1>{studio?.name ?? 'Studio workspace.'}</h1>
        {studio && <span className={`status ${studio.verified ? 'confirmed' : 'requested'}`}>{studio.verified ? 'Verified' : 'Awaiting verification'}</span>}
      </div>
      {msg && <p className="notice" role="status">{msg}</p>}

      {ready && !studio && (
        <form className="panel formPanel" onSubmit={register}>
          <h2>Register your studio</h2>
          <label>Business name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
          <label>Address<input required maxLength={200} value={address} onChange={e => setAddress(e.target.value)} /></label>
          <label>Description<textarea maxLength={1000} value={description} onChange={e => setDescription(e.target.value)} /></label>
          <label className="check"><input type="checkbox" required /><span>We are a licensed spa, massage or medical spa business, our staff are adults working freely, and we accept the <Link href="/conduct">code of conduct</Link>.</span></label>
          <button className="primary">Submit studio for review</button>
        </form>
      )}

      {studio && (
        <>
          <div className="tabs">
            {TABS.map(t => <button key={t} aria-pressed={tab === t} onClick={() => { setTab(t); setMsg(''); }}>{t}</button>)}
          </div>
          {tab === 'Bookings' && <BookingsPanel studioId={studio.id} onError={setMsg} />}
          {tab === 'Services' && <ServicesPanel studioId={studio.id} services={services} onChange={load} onError={setMsg} />}
          {tab === 'Team' && <TeamPanel studioId={studio.id} staff={staff} services={services} onChange={load} onError={setMsg} />}
          {tab === 'Availability' && <AvailabilityPanel staff={staff} onError={setMsg} />}
        </>
      )}
    </main>
  );
}

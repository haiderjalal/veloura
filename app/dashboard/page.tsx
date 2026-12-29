"use client";
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formatDateTime, formatPkr } from '@/lib/format';
import { PaymentSubmit } from '@/components/payment-submit';
import type { Booking } from '@/lib/types';

type Row = Booking & { payment_submissions: { status: string } | null };

export default function Dashboard() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('Loading your bookings…');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return setMsg('Connect Supabase to use the customer dashboard.');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace('/login?next=/dashboard');
    setEmail(user.email ?? '');
    const { data, error } = await supabase.from('bookings')
      .select('id,status,total_pkr,created_at,customer_note,wellness_services(name),studios(name,address),availability_slots(starts_at),payment_submissions(status)')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false });
    if (error) return setMsg('We couldn’t load your bookings. Please refresh the page.');
    setRows(data as unknown as Row[]);
    setMsg(data.length ? '' : 'No bookings yet. Explore the services to make your first request.');
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function cancel(id: string) {
    if (!supabase || !window.confirm('Cancel this booking?')) return;
    const { error } = await supabase.rpc('set_booking_status', { p_booking_id: id, p_status: 'cancelled' });
    setError(error?.message ?? '');
    load();
  }

  return (
    <main className="subpage">
      <div className="pageHead">
        <p className="eyebrow">Your sanctuary</p>
        <h1>Your bookings.</h1>
        <p>{email}</p>
        <Link className="primary" href="/#experiences">Explore services</Link>
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
      <div className="bookingList">
        {rows.map(b => {
          const canPay = b.status === 'requested' || b.status === 'awaiting_payment';
          return (
            <article className="bookingRow" key={b.id}>
              <div>
                <b>{b.wellness_services?.name ?? 'Wellness appointment'}</b>
                <p>{b.studios?.name ?? 'Studio'}{b.studios?.address ? ` · ${b.studios.address}` : ''}</p>
                {b.availability_slots && <p>{formatDateTime(b.availability_slots.starts_at)}</p>}
                <small>Reference: {b.id.slice(0, 8)}</small>
              </div>
              <div className="bookingRight">
                <strong>{formatPkr(b.total_pkr)}</strong>
                <span className={`status ${b.status}`}>{b.status.replaceAll('_', ' ')}</span>
                {canPay && <button className="smallAction danger" onClick={() => cancel(b.id)}>Cancel</button>}
              </div>
              {canPay && <PaymentSubmit bookingId={b.id} rejected={b.payment_submissions?.status === 'rejected'} onSubmitted={load} />}
            </article>
          );
        })}
        {msg && <p className="notice">{msg}</p>}
      </div>
      <button className="secondary" onClick={async () => { await supabase?.auth.signOut(); router.push('/'); }}>Sign out</button>
    </main>
  );
}

"use client";
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatDateTime, formatPkr } from '@/lib/format';
import type { BookingStatus } from '@/lib/types';

interface Row {
  id: string; status: BookingStatus; total_pkr: number; customer_name: string;
  customer_note: string | null; service_name: string; staff_name: string; starts_at: string;
}

export function BookingsPanel({ studioId, onError }: { studioId: string; onError: (msg: string) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('studio_bookings', { p_studio: studioId });
    if (error) return onError('Bookings could not be loaded.');
    setRows(data as Row[]);
  }, [studioId, onError]);

  useEffect(() => { load(); }, [load]);

  async function change(id: string, status: BookingStatus) {
    if (!supabase || (status === 'rejected' && !window.confirm('Decline this booking?'))) return;
    const { error } = await supabase.rpc('set_booking_status', { p_booking_id: id, p_status: status });
    onError(error?.message ?? '');
    load();
  }

  if (!rows) return <p className="notice">Loading bookings…</p>;
  if (!rows.length) return <p className="notice">No booking requests yet.</p>;

  return (
    <div className="bookingList">
      {rows.map(b => (
        <article className="bookingRow" key={b.id}>
          <div>
            <b>{b.service_name}</b>
            <p>{b.customer_name || 'Guest'} · with {b.staff_name} · {formatDateTime(b.starts_at)}</p>
            {b.customer_note && <p>“{b.customer_note}”</p>}
          </div>
          <div className="bookingRight">
            <strong>{formatPkr(b.total_pkr)}</strong>
            <span className={`status ${b.status}`}>{b.status.replaceAll('_', ' ')}</span>
            {b.status === 'requested' && <button className="smallAction" onClick={() => change(b.id, 'awaiting_payment')}>Accept</button>}
            {(b.status === 'requested' || b.status === 'awaiting_payment') && <button className="smallAction danger" onClick={() => change(b.id, 'rejected')}>Decline</button>}
            {b.status === 'confirmed' && new Date(b.starts_at) <= new Date() && <button className="smallAction" onClick={() => change(b.id, 'completed')}>Mark completed</button>}
          </div>
        </article>
      ))}
    </div>
  );
}

"use client";
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatDateTime, formatTime } from '@/lib/format';
import type { Staff } from '@/lib/types';

interface Slot { id: string; staff_id: string; starts_at: string; ends_at: string; is_available: boolean }

export function AvailabilityPanel({ staff, onError }: { staff: Staff[]; onError: (msg: string) => void }) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [staffId, setStaffId] = useState('');
  const [start, setStart] = useState('');
  const [length, setLength] = useState('60');
  const [weeks, setWeeks] = useState('1');
  const selected = staffId || staff[0]?.id || '';

  const load = useCallback(async () => {
    if (!supabase || !staff.length) return;
    const { data, error } = await supabase.from('availability_slots')
      .select('id,staff_id,starts_at,ends_at,is_available')
      .in('staff_id', staff.map(s => s.id))
      .gte('starts_at', new Date().toISOString()).order('starts_at').limit(200);
    if (error) return onError('Availability could not be loaded.');
    setSlots(data);
  }, [staff, onError]);

  useEffect(() => { load(); }, [load]);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !selected) return;
    const first = new Date(start);
    if (first.getTime() <= Date.now()) return onError('Choose a time in the future.');
    const rows = Array.from({ length: Number(weeks) }, (_, week) => {
      const from = new Date(first);
      from.setDate(from.getDate() + week * 7);
      return { staff_id: selected, starts_at: from.toISOString(), ends_at: new Date(from.getTime() + Number(length) * 60_000).toISOString() };
    });
    const { error } = await supabase.from('availability_slots').insert(rows);
    if (error) return onError('Those times could not be published. Check they don’t overlap existing ones.');
    onError('');
    load();
  }

  async function remove(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from('availability_slots').delete().eq('id', id);
    if (error) onError('This time has booking history and can’t be removed.');
    load();
  }

  if (!staff.length) return <p className="notice">Add a team member before publishing times.</p>;

  return (
    <>
      <form className="panel formPanel" onSubmit={publish}>
        <h2>Publish open times</h2>
        <div className="formGrid">
          <label>Team member
            <select value={selected} onChange={e => setStaffId(e.target.value)}>
              {staff.map(s => <option key={s.id} value={s.id}>{s.display_name}</option>)}
            </select>
          </label>
          <label>Starts<input type="datetime-local" required value={start} onChange={e => setStart(e.target.value)} /></label>
          <label>Length
            <select value={length} onChange={e => setLength(e.target.value)}>
              {[30, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </label>
          <label>Repeat weekly
            <select value={weeks} onChange={e => setWeeks(e.target.value)}>
              {[1, 2, 4, 8].map(w => <option key={w} value={w}>{w === 1 ? 'Just once' : `For ${w} weeks`}</option>)}
            </select>
          </label>
        </div>
        <button className="primary">Publish</button>
      </form>
      <div className="panel formPanel">
        <h2>Upcoming times</h2>
        {slots.map(s => (
          <p className="simpleRow" key={s.id}>
            <span>{formatDateTime(s.starts_at)} – {formatTime(s.ends_at)} · {staff.find(m => m.id === s.staff_id)?.display_name}</span>
            {s.is_available ? <button className="smallAction danger" onClick={() => remove(s.id)}>Remove</button> : <span className="status confirmed">booked</span>}
          </p>
        ))}
        {!slots.length && <p className="muted">No upcoming times published.</p>}
      </div>
    </>
  );
}

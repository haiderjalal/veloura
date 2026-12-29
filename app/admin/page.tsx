"use client";
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formatPkr } from '@/lib/format';
import type { Studio } from '@/lib/types';

interface Pending {
  id: string;
  total_pkr: number;
  payment_submissions: { method: string; reference: string | null; proof_storage_path: string | null } | null;
  studios: { name: string } | null;
}

export default function Admin() {
  const router = useRouter();
  const [payments, setPayments] = useState<Pending[]>([]);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [allowed, setAllowed] = useState(false);
  const [msg, setMsg] = useState('Checking administrator access…');

  const load = useCallback(async () => {
    if (!supabase) return setMsg('Connect Supabase first.');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace('/login?next=/admin');
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') return setMsg('Administrator access required.');
    const [paymentResult, studioResult] = await Promise.all([
      supabase.from('bookings').select('id,total_pkr,payment_submissions(method,reference,proof_storage_path),studios(name)').eq('status', 'payment_review').order('created_at'),
      supabase.from('studios').select('id,name,address,description,verified').order('verified').order('created_at'),
    ]);
    if (paymentResult.error || studioResult.error) return setMsg('The review queue could not be loaded.');
    setPayments(paymentResult.data as unknown as Pending[]);
    setStudios(studioResult.data);
    setAllowed(true);
    setMsg('');
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function review(id: string, approved: boolean) {
    if (!supabase || !window.confirm(approved ? 'Approve this payment? Check it arrived in the provider account first.' : 'Reject this payment?')) return;
    const { error } = await supabase.rpc('review_booking_payment', { p_booking_id: id, p_approve: approved });
    setMsg(error?.message ?? (approved ? 'Payment approved.' : 'Payment rejected.'));
    if (!error) setPayments(list => list.filter(p => p.id !== id));
  }

  async function openProof(id: string, path: string) {
    if (!supabase) return;
    const { data, error } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 60);
    if (error) return setMsg('The proof file could not be opened.');
    setProofs(current => ({ ...current, [id]: data.signedUrl }));
  }

  async function verify(id: string, verified: boolean) {
    if (!supabase) return;
    const { error } = await supabase.from('studios').update({ verified }).eq('id', id);
    if (error) return setMsg('The studio could not be updated.');
    setStudios(list => list.map(s => s.id === id ? { ...s, verified } : s));
  }

  return (
    <main className="subpage">
      <div className="pageHead">
        <p className="eyebrow">Administration</p>
        <h1>Review desk.</h1>
      </div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {allowed && (
        <>
          <h2>Payments awaiting review</h2>
          <div className="bookingList">
            {payments.map(p => {
              const proof = p.payment_submissions?.proof_storage_path;
              return (
                <article className="bookingRow" key={p.id}>
                  <div>
                    <b>{p.studios?.name ?? 'Studio booking'}</b>
                    <p>{p.payment_submissions?.method.replace('_', ' ')} · {p.payment_submissions?.reference ?? 'No reference'}</p>
                    <small>{p.id}</small>
                  </div>
                  <div className="bookingRight">
                    <strong>{formatPkr(p.total_pkr)}</strong>
                    {proofs[p.id]
                      ? <a className="smallAction" href={proofs[p.id]} target="_blank" rel="noopener noreferrer">Open proof ↗</a>
                      : proof && <button className="smallAction" onClick={() => openProof(p.id, proof)}>View proof</button>}
                    <button className="smallAction" onClick={() => review(p.id, true)}>Approve</button>
                    <button className="smallAction danger" onClick={() => review(p.id, false)}>Reject</button>
                  </div>
                </article>
              );
            })}
            {!payments.length && <p className="muted">Nothing to review.</p>}
          </div>
          <h2>Studios</h2>
          <div className="bookingList">
            {studios.map(s => (
              <article className="bookingRow" key={s.id}>
                <div><b>{s.name}</b><p>{s.address}</p>{s.description && <p>{s.description}</p>}</div>
                <div className="bookingRight">
                  <span className={`status ${s.verified ? 'confirmed' : 'requested'}`}>{s.verified ? 'Verified' : 'Pending'}</span>
                  <button className="smallAction" onClick={() => verify(s.id, !s.verified)}>{s.verified ? 'Suspend' : 'Verify'}</button>
                </div>
              </article>
            ))}
            {!studios.length && <p className="muted">No studio applications yet.</p>}
          </div>
        </>
      )}
    </main>
  );
}

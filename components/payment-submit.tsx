"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const instructions = process.env.NEXT_PUBLIC_PAYMENT_INSTRUCTIONS;

export function PaymentSubmit({ bookingId, rejected, onSubmitted }: { bookingId: string; rejected: boolean; onSubmitted: () => void }) {
  const [method, setMethod] = useState('easypaisa');
  const [reference, setReference] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !file) return;
    if (file.size > MAX_PROOF_BYTES) return setMsg('Please choose a file smaller than 5 MB.');
    setBusy(true);
    setMsg('');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); return setMsg('Please sign in again.'); }
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${user.id}/${bookingId}/${crypto.randomUUID()}.${ext}`;
    const upload = await supabase.storage.from('payment-proofs').upload(path, file, { upsert: false, contentType: file.type });
    if (upload.error) { setBusy(false); return setMsg('The file could not be uploaded. Please try again.'); }
    const { error } = await supabase.rpc('submit_payment_proof', { p_booking_id: bookingId, p_method: method, p_reference: reference, p_path: path });
    setBusy(false);
    if (error) return setMsg(error.message);
    onSubmitted();
  }

  return (
    <form className="paymentForm" onSubmit={submit}>
      {rejected && <p className="notice">Your last proof could not be verified. Please check it and send it again.</p>}
      <p className="muted">{instructions || 'Ask the studio for its payment account details, then upload your receipt here.'}</p>
      <label>Payment method
        <select value={method} onChange={e => setMethod(e.target.value)}>
          <option value="easypaisa">EasyPaisa</option>
          <option value="jazzcash">JazzCash</option>
          <option value="bank_transfer">Bank transfer</option>
        </select>
      </label>
      <label>Transaction reference
        <input value={reference} onChange={e => setReference(e.target.value)} maxLength={100} />
      </label>
      <label>Receipt (JPG, PNG or PDF)
        <input type="file" accept="image/jpeg,image/png,application/pdf" required onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <button className="smallAction" disabled={busy || !file}>{busy ? 'Submitting…' : 'Submit proof'}</button>
      {msg && <small role="alert">{msg}</small>}
    </form>
  );
}

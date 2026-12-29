"use client";
import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return setMsg('Connect Supabase first.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    setMsg(error ? 'This link may have expired. Request a new one from the sign-in page.' : 'Your password has been updated.');
  }

  return (
    <main className="subpage">
      <div className="panel authPanel">
        <p className="eyebrow">Your Veloura account</p>
        <h1>Choose a new password.</h1>
        <form onSubmit={submit}>
          <label>New password<input type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
          <button className="primary full" disabled={busy}>{busy ? 'Please wait…' : 'Update password'}</button>
        </form>
        {msg && <p className="notice" role="status">{msg}</p>}
        <p><Link href="/login">← Back to sign in</Link></p>
      </div>
    </main>
  );
}

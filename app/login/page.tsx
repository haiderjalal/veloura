"use client";
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

/** Only follow redirects that stay on this site. */
const safeNext = (value: string | null): string => value && /^\/(?![/\\])/.test(value) ? value : '/dashboard';

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return setMsg('Add your Supabase URL and anon key to .env.local first.');
    setBusy(true);
    setMsg('');
    const r = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { display_name: name } } });
    setBusy(false);
    if (r.error) setMsg(r.error.message);
    else if (mode === 'up' && !r.data.session) setMsg('Check your email to confirm your account.');
    else router.push(next);
  }

  async function resetPassword() {
    if (!supabase) return setMsg('Add your Supabase URL and anon key to .env.local first.');
    if (!email) return setMsg('Enter your email address first.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setMsg(error ? error.message : 'If that address has an account, a reset link is on its way.');
  }

  return (
    <main className="subpage">
      <div className="panel authPanel">
        <p className="eyebrow">Your Veloura account</p>
        <h1>{mode === 'in' ? 'Welcome back.' : 'Create your account.'}</h1>
        <p>Sign in to manage your appointments.</p>
        <div className="tabs">
          <button aria-pressed={mode === 'in'} onClick={() => setMode('in')}>Sign in</button>
          <button aria-pressed={mode === 'up'} onClick={() => setMode('up')}>Register</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'up' && <label>Full name<input required autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></label>}
          <label>Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" minLength={8} required autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} /></label>
          <button className="primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
        </form>
        {mode === 'in' && <button className="linkButton" onClick={resetPassword}>Forgot your password?</button>}
        {msg && <p className="notice" role="status">{msg}</p>}
        {!isSupabaseConfigured && <p className="muted">Supabase is not configured yet. See README.md for setup.</p>}
        <p><Link href="/">← Back to home</Link></p>
      </div>
    </main>
  );
}

export default function Login() {
  return <Suspense fallback={<main className="subpage">Loading…</main>}><LoginForm /></Suspense>;
}

"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export function SiteNav() {
  const pathname = usePathname();
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setIsAdmin(false);
    if (!supabase || !userId) return;
    supabase.from('profiles').select('role').eq('id', userId).single().then(({ data }) => setIsAdmin(data?.role === 'admin'));
  }, [userId]);

  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: '/#experiences', label: 'Experiences' },
    { href: '/dashboard', label: 'My bookings' },
    { href: '/studio', label: 'For studios' },
    ...(isAdmin ? [{ href: '/admin', label: 'Admin' }] : []),
  ];

  return (
    <nav className="nav" aria-label="Main">
      <Link className="brand" href="/">veloura<span>.</span></Link>
      <div id="nav-links" className={open ? 'navlinks open' : 'navlinks'}>
        {links.map(link => (
          <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : undefined} onClick={() => setOpen(false)}>
            {link.label}
          </Link>
        ))}
      </div>
      <div className="navActions">
        <Link className="navcta" href={userId ? '/dashboard' : '/login'}>{userId ? 'My account' : 'Sign in'} <ArrowUpRight size={14} /></Link>
        <button className="menuButton" aria-expanded={open} aria-controls="nav-links" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </nav>
  );
}

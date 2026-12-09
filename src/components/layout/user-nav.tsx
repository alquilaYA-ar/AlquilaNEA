'use client';

import { useState, useEffect, useCallback, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { User as AuthUser } from '@supabase/supabase-js';
import {
  User,
  LogOut,
  UserCheck,
  Building2,
  Shield,
  PlusCircle,
  Menu,
  X,
  Search,
  Mail,
  ListChecks,
  type LucideIcon,
} from 'lucide-react';
import { getCurrentUser, signOut } from '@/actions/auth';
import { createClient } from '@/lib/supabase/client';
import { Profile } from '@/types/database';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function UserNav() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { user, profile } = await getCurrentUser();
    setCurrentUser(user as AuthUser | null);
    setCurrentProfile(profile);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load, pathname]);

  useEffect(() => {
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      load();
    });
    return () => subscription.unsubscribe();
  }, [load]);

  const handleSignOut = async () => {
    await signOut();
    setCurrentUser(null);
    setCurrentProfile(null);
    window.location.href = '/';
  };

  const isAdmin =
    currentProfile?.es_admin === true || (currentProfile?.tipo_anunciante as string) === 'admin';
  const displayName =
    currentProfile?.nombre_inmobiliaria || currentProfile?.nombre_completo || 'Mi Cuenta';
  const isDuenoDirecto = currentProfile?.tipo_anunciante === 'dueno_directo';

  // Enlaces del menú móvil: mismos destinos que la nav de escritorio + UserNav
  const mobileLinks: MobileLink[] = [
    { href: '/propiedades', label: 'Explorar Alquileres', icon: Search },
    { href: '/contacto', label: 'Contacto', icon: Mail },
  ];
  if (!loading) {
    if (!currentUser) {
      mobileLinks.push(
        { href: '/login', label: 'Ingresar', icon: User },
        { href: '/publicar', label: 'Publicar Gratis', icon: PlusCircle }
      );
    } else if (isAdmin) {
      mobileLinks.push(
        { href: '/admin', label: 'Panel Administrador', icon: Shield },
        { href: '/mi-cuenta', label: 'Mis Datos', icon: User }
      );
    } else {
      mobileLinks.push(
        { href: '/mis-publicaciones', label: 'Mis Avisos', icon: ListChecks },
        { href: '/publicar', label: 'Publicar Gratis', icon: PlusCircle },
        { href: '/mi-cuenta', label: displayName, icon: isDuenoDirecto ? UserCheck : Building2 }
      );
    }
  }

  const mobileMenu = (
    <MobileMenu
      links={mobileLinks}
      pathname={pathname}
      onSignOut={currentUser && !loading ? handleSignOut : undefined}
    />
  );

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-20 h-8 rounded-xl bg-slate-100 animate-pulse" />
        {mobileMenu}
      </div>
    );
  }

  // 1. USUARIO NO AUTENTICADO (VISITANTE)
  if (!currentUser) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="text-sm font-semibold text-slate-700 hover:text-slate-900 transition px-3 py-2 hidden sm:flex items-center gap-1.5"
        >
          <User className="w-4 h-4 text-slate-500" />
          <span>Ingresar</span>
        </Link>

        <Link
          href="/publicar"
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-sm hover:shadow transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Publicar Gratis</span>
          <span className="sm:hidden">Publicar</span>
        </Link>

        {mobileMenu}
      </div>
    );
  }

  // 2. USUARIO ADMINISTRADOR (Vista limpia y exclusiva de gestión)
  if (isAdmin) {
    return (
      <div className="flex items-center gap-2.5">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition"
        >
          <Shield className="w-3.5 h-3.5 text-orange-400" />
          <span className="hidden sm:inline">Panel Administrador</span>
          <span className="sm:hidden">Admin</span>
        </Link>

        <Link
          href="/mi-cuenta"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-semibold text-slate-700 transition"
        >
          <User className="w-3.5 h-3.5 text-slate-500" />
          <span>Mis Datos</span>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="hidden md:flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Cerrar Sesión</span>
        </button>

        {mobileMenu}
      </div>
    );
  }

  // 3. ANUNCIANTE REGULAR (DUEÑO DIRECTO O INMOBILIARIA)
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/mis-publicaciones"
        className="text-sm font-semibold text-slate-600 hover:text-orange-600 transition px-2 py-1.5 hidden md:block"
      >
        Mis Avisos
      </Link>

      <Link
        href="/publicar"
        className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-sm hover:shadow transition"
      >
        <PlusCircle className="w-4 h-4" />
        <span className="hidden sm:inline">Publicar Gratis</span>
        <span className="sm:hidden">Publicar</span>
      </Link>

      <div className="hidden md:flex items-center gap-1.5 pl-3 border-l border-slate-200">
        <Link
          href="/mi-cuenta"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 text-xs font-semibold text-slate-800 transition"
          title="Ver y editar mis datos"
        >
          {isDuenoDirecto ? (
            <UserCheck className="w-3.5 h-3.5 text-orange-600" />
          ) : (
            <Building2 className="w-3.5 h-3.5 text-blue-700" />
          )}
          <span className="max-w-[130px] truncate">{displayName}</span>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Cerrar Sesión"
          title="Cerrar Sesión"
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden lg:inline">Cerrar Sesión</span>
        </button>
      </div>

      {mobileMenu}
    </div>
  );
}

type MobileLink = { href: string; label: string; icon: LucideIcon };

function MobileMenu({
  links,
  pathname,
  onSignOut,
}: {
  links: MobileLink[];
  pathname: string;
  onSignOut?: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  // Cerrar al cambiar de ruta
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    // Foco al primer elemento del panel
    const first = panelRef.current?.querySelector<HTMLElement>('a[href], button:not([disabled])');
    first?.focus();

    // Bloqueo de scroll del body
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      close(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, close]);

  // Si el foco sale del panel con Tab, cerrar
  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (!next) return;
    if (panelRef.current?.contains(next) || buttonRef.current?.contains(next)) return;
    close(false);
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const panel = (
    <div className={cn('md:hidden', !open && 'hidden')}>
      <div className="fixed inset-0 top-16 z-40 bg-slate-900/40" aria-hidden="true" />
      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-label="Menú principal"
        onBlur={handleBlur}
        className="fixed inset-x-0 top-16 z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate-200 bg-white shadow-lg"
      >
        <nav aria-label="Navegación móvil" className="px-4 py-3">
          <ul className="space-y-1">
            {links.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-3 text-base font-semibold transition',
                      active
                        ? 'bg-orange-50 text-orange-800'
                        : 'text-slate-800 hover:bg-slate-100'
                    )}
                  >
                    <Icon className="w-5 h-5 shrink-0 text-slate-500" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {onSignOut && (
            <div className="mt-2 border-t border-slate-200 pt-2">
              <Button
                variant="ghost"
                size="lg"
                loading={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  await onSignOut();
                }}
                className="w-full justify-start px-3 font-semibold text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                {!signingOut && <LogOut aria-hidden="true" />}
                Cerrar Sesión
              </Button>
            </div>
          )}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Menú"
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </Button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
}

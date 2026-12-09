'use client';

import { useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Trash2 } from 'lucide-react';
import { deleteMyAccount } from '@/actions/auth';

/** Zona de peligro de "Mi cuenta": el usuario borra su cuenta, avisos y fotos. */
export function DeleteAccountSection() {
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await deleteMyAccount(password);
      if (!res.success) {
        setError(res.error ?? 'No pudimos borrar la cuenta.');
        return;
      }
      router.replace('/');
      router.refresh();
    });
  };

  return (
    <section
      aria-labelledby={`${uid}-titulo`}
      className="max-w-2xl mx-auto px-4 sm:px-6 pb-10"
    >
      <div className="rounded-2xl border border-red-200 bg-red-50/40 p-6 space-y-3">
        <h2 id={`${uid}-titulo`} className="text-sm font-bold uppercase tracking-wider text-red-700">
          Eliminar mi cuenta
        </h2>
        <p className="text-sm text-slate-700">
          Se borran tu cuenta, todos tus avisos y sus fotos. No se puede deshacer.
        </p>

        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-300 bg-white text-red-700 text-sm font-semibold hover:bg-red-50 transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Quiero eliminar mi cuenta
          </button>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label htmlFor={`${uid}-clave`} className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Confirmá con tu contraseña
              </label>
              <input
                id={`${uid}-clave`}
                type="password"
                required
                maxLength={72}
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby={error ? `${uid}-error` : undefined}
                className="w-full sm:max-w-xs bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            {error && (
              <p id={`${uid}-error`} role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={isPending || !password}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Trash2 className="w-4 h-4" aria-hidden="true" />}
                {isPending ? 'Eliminando…' : 'Eliminar definitivamente'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setPassword('');
                  setError(null);
                }}
                disabled={isPending}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

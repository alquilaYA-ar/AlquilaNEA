'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import { reportProperty } from '@/actions/reports';
import { MOTIVOS_DENUNCIA, MOTIVOS_DENUNCIA_LABELS, type MotivoDenuncia } from '@/lib/validations/report';

/** "Denunciar aviso": abre un diálogo accesible con el formulario de denuncia. */
export function ReportButton({ propertyId }: { propertyId: string }) {
  const uid = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState<MotivoDenuncia | ''>('');
  const [detalle, setDetalle] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  // <dialog> nativo: trampa de foco, Escape y devolución del foco los maneja el navegador
  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => {
      if (sent) {
        setSent(false);
        setMotivo('');
        setDetalle('');
      }
      setError(null);
    };
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, [sent]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!motivo) {
      setError('Elegí un motivo.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await reportProperty({ propertyId, motivo, detalle, website });
      if (res.success) setSent(true);
      else setError(res.error ?? 'No pudimos enviar la denuncia.');
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-600 transition cursor-pointer"
      >
        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
        Denunciar aviso
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`${uid}-titulo`}
        className="w-[min(32rem,calc(100vw-2rem))] rounded-2xl p-0 shadow-2xl backdrop:bg-black/50"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <h2 id={`${uid}-titulo`} className="text-lg font-bold text-slate-900">
              {sent ? 'Gracias por avisarnos' : 'Denunciar este aviso'}
            </h2>
            <button type="button" onClick={close} aria-label="Cerrar" className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {sent ? (
            <div className="space-y-4" role="status">
              <p className="text-sm text-slate-600">
                Revisamos todas las denuncias. Si el aviso no cumple las reglas, lo damos de baja.
              </p>
              <button type="button" onClick={close} className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer">
                Listo
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <fieldset>
                <legend className="text-sm font-semibold text-slate-800 mb-2">¿Qué problema tiene?</legend>
                <div className="space-y-1.5">
                  {MOTIVOS_DENUNCIA.map((m) => (
                    <label key={m} className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 text-sm cursor-pointer has-[:checked]:border-orange-500 has-[:checked]:bg-orange-50">
                      <input
                        type="radio"
                        name={`${uid}-motivo`}
                        value={m}
                        checked={motivo === m}
                        onChange={() => setMotivo(m)}
                        className="text-orange-600 focus:ring-orange-500"
                      />
                      {MOTIVOS_DENUNCIA_LABELS[m]}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor={`${uid}-detalle`} className="text-sm font-semibold text-slate-800">
                  Detalle (opcional)
                </label>
                <textarea
                  id={`${uid}-detalle`}
                  value={detalle}
                  onChange={(e) => setDetalle(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Contanos qué pasó…"
                  className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              {/* Honeypot: invisible para personas */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="hidden"
              />

              {error && (
                <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex gap-2 justify-end">
                <button type="button" onClick={close} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  {isPending ? 'Enviando…' : 'Enviar denuncia'}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}

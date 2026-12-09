'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { setReportState, type AdminReport } from '@/actions/admin';
import { MOTIVOS_DENUNCIA_LABELS, type MotivoDenuncia } from '@/lib/validations/report';
import { timeAgo } from '@/lib/dates';

type Estado = AdminReport['estado'];
type Filtro = Estado | 'todas';

const ESTADO_STYLES: Record<Estado, string> = {
  pendiente: 'bg-amber-100 text-amber-900',
  revisada: 'bg-emerald-100 text-emerald-800',
  descartada: 'bg-slate-100 text-slate-600',
};

export function AdminReportsTable({ initialReports }: { initialReports: AdminReport[] }) {
  const [reports, setReports] = useState(initialReports);
  const [filtro, setFiltro] = useState<Filtro>('pendiente');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibles = filtro === 'todas' ? reports : reports.filter((r) => r.estado === filtro);
  const pendientes = reports.filter((r) => r.estado === 'pendiente').length;

  const changeState = async (id: string, estado: Estado) => {
    setBusyId(id);
    setError(null);
    const res = await setReportState(id, estado);
    if (res.success) setReports((prev) => prev.map((r) => (r.id === id ? { ...r, estado } : r)));
    else setError(res.error ?? 'No se pudo actualizar la denuncia.');
    setBusyId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar denuncias por estado">
        {(['pendiente', 'revisada', 'descartada', 'todas'] as Filtro[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => setFiltro(f)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
              filtro === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f === 'pendiente' ? `Pendientes (${pendientes})` : f === 'todas' ? 'Todas' : `${f}s`}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2">
          {error}
        </p>
      )}

      {visibles.length === 0 ? (
        <p className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No hay denuncias {filtro === 'todas' ? '' : `${filtro}s`}.
        </p>
      ) : (
        <ul className="space-y-3">
          {visibles.map((r) => (
            <li key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900">
                    {MOTIVOS_DENUNCIA_LABELS[r.motivo as MotivoDenuncia] ?? r.motivo}
                  </p>
                  <p className="text-xs text-slate-500">
                    {timeAgo(r.created_at)} ·{' '}
                    {r.propiedad ? (
                      <Link href={`/propiedad/${r.propiedad.id}`} target="_blank" className="font-semibold text-orange-700 hover:underline">
                        {r.propiedad.titulo}
                      </Link>
                    ) : (
                      'Aviso eliminado'
                    )}
                    {r.propiedad && ` (${r.propiedad.estado})`}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${ESTADO_STYLES[r.estado]}`}>
                  {r.estado}
                </span>
              </div>

              {r.detalle && <p className="text-sm text-slate-700 whitespace-pre-line bg-slate-50 rounded-xl p-3">{r.detalle}</p>}

              <div className="flex flex-wrap gap-2">
                {busyId === r.id ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-500" aria-label="Actualizando" />
                ) : (
                  <>
                    {r.estado !== 'revisada' && (
                      <button type="button" onClick={() => changeState(r.id, 'revisada')} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                        Marcar revisada
                      </button>
                    )}
                    {r.estado !== 'descartada' && (
                      <button type="button" onClick={() => changeState(r.id, 'descartada')} className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer">
                        Descartar
                      </button>
                    )}
                    {r.estado !== 'pendiente' && (
                      <button type="button" onClick={() => changeState(r.id, 'pendiente')} className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-bold cursor-pointer">
                        Volver a pendiente
                      </button>
                    )}
                    {r.propiedad && (
                      <Link href="/admin/publicaciones" className="px-3 py-1.5 rounded-lg text-orange-700 hover:bg-orange-50 text-xs font-bold">
                        Gestionar aviso →
                      </Link>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

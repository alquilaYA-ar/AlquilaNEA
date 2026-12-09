import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

/** Contenedor común de Términos y Privacidad. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="max-w-3xl mx-auto px-4 py-12 space-y-6 text-sm text-slate-700 leading-relaxed">
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold text-slate-900">{title}</h1>
        <p className="text-xs text-slate-500">Última actualización: {LEGAL.ultimaActualizacion}</p>
      </header>
      {children}
    </article>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

/** Ficha del responsable: solo muestra los datos cargados en src/lib/legal.ts. */
export function ResponsableInfo() {
  const rows = [
    ['Responsable', LEGAL.responsable],
    ['CUIT', LEGAL.cuit],
    ['Domicilio', LEGAL.domicilio],
    ['Correo', LEGAL.email],
  ].filter(([, value]) => value);

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 p-4">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-semibold text-slate-800">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <dt className="font-semibold text-slate-800">Contacto</dt>
      <dd>
        <Link href="/contacto" className="text-orange-700 underline">
          Formulario de contacto
        </Link>
      </dd>
    </dl>
  );
}

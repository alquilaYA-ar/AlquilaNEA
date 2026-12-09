import { getReports } from '@/actions/admin';
import { AdminNav } from '@/components/admin/admin-nav';
import { AdminReportsTable } from '@/components/admin/admin-reports-table';

export const dynamic = 'force-dynamic';

export default async function AdminDenunciasPage() {
  // El layout de /admin ya verificó que el usuario sea administrador
  const { reports, error } = await getReports();

  return (
    <div className="space-y-6">
      <AdminNav />
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Denuncias de avisos</h1>
        <p className="text-sm text-slate-500">
          Revisá cada denuncia. Si el aviso no cumple las reglas, pausalo o eliminalo desde Publicaciones.
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error} ¿Ejecutaste <code>supabase/requisitos_y_confianza.sql</code>?
        </p>
      ) : (
        <AdminReportsTable initialReports={reports} />
      )}
    </div>
  );
}

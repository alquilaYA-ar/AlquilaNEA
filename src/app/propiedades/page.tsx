import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchX, SlidersHorizontal } from 'lucide-react';
import { searchProperties } from '@/actions/properties';
import { getProvincias } from '@/actions/locations';
import { PropertyCard } from '@/components/properties/property-card';
import { FilterSidebar } from '@/components/search/filter-sidebar';
import { GeoSelector } from '@/components/search/geo-selector';
import { Pagination } from '@/components/search/pagination';
import { propertyFilterSchema } from '@/lib/validations/property';

export const metadata: Metadata = {
  title: 'Explorar Alquileres en Corrientes y Chaco',
  description:
    'Buscá departamentos, casas, PH y monoambientes en alquiler en Corrientes Capital, Resistencia y todo el NEA. Filtrá por precio, ambientes y dueño directo.',
  alternates: { canonical: '/propiedades' },
};

interface PropiedadesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/** Filtros que cuentan para el badge "Filtros (n)" en el celular. */
const FILTER_KEYS = [
  'tipoAnunciante', 'tipoInmueble', 'ambientes', 'precioMin', 'precioMax', 'cochera', 'terrazaBalcon',
  'patio', 'aceptaMascotas', 'expensasIncluidas', 'amoblado', 'garantia',
];

export default async function PropiedadesPage({ searchParams }: PropiedadesPageProps) {
  const resolvedParams = await searchParams;

  // Solo parámetros de un valor (string); el resto se ignora
  const params = Object.fromEntries(
    Object.entries(resolvedParams).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== '')
  );
  const parsed = propertyFilterSchema.safeParse(params);
  const filters = parsed.success ? parsed.data : propertyFilterSchema.parse({});

  const [provincias, searchResult] = await Promise.all([getProvincias(), searchProperties(filters)]);
  const { properties, totalCount, page: currentPage, totalPages } = searchResult;

  const activeFilters = FILTER_KEYS.filter((k) => params[k]).length;

  const filterSidebar = (
    <FilterSidebar
      key={new URLSearchParams(Object.entries(params).filter(([k]) => k !== 'page')).toString()}
    />
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Selector Geográfico Superior */}
      <div>
        <GeoSelector
          key={`${filters.provinciaId ?? ''}-${filters.localidadId ?? ''}-${filters.barrioId ?? ''}`}
          provincias={provincias}
          initialProvinciaId={filters.provinciaId}
          initialLocalidadId={filters.localidadId}
          initialBarrioId={filters.barrioId}
          compact
        />
      </div>

      {/* Cabecera de Resultados */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-4 border-b border-slate-200 gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Alquileres disponibles</h1>
          <p className="text-xs sm:text-sm text-slate-500" aria-live="polite">
            Se encontraron <span className="font-semibold text-slate-800">{totalCount}</span> propiedades.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Filtros: desplegables en el celular para que los resultados queden arriba */}
        <div className="lg:col-span-1">
          <details className="lg:hidden group rounded-2xl border border-slate-200 bg-white">
            <summary className="flex items-center justify-between px-4 py-3 cursor-pointer list-none font-semibold text-sm text-slate-800">
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                Filtros{activeFilters > 0 && ` (${activeFilters})`}
              </span>
              <span className="text-xs text-slate-500 group-open:hidden">Mostrar</span>
              <span className="text-xs text-slate-500 hidden group-open:inline">Ocultar</span>
            </summary>
            <div className="border-t border-slate-100">{filterSidebar}</div>
          </details>
          <div className="hidden lg:block">{filterSidebar}</div>
        </div>

        {/* Resultados */}
        <div className="lg:col-span-3">
          {properties.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {properties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
              <Pagination currentPage={currentPage} totalPages={totalPages} />
            </>
          ) : (
            <EmptyState
              title="No se encontraron propiedades con estos filtros"
              text="Probá ampliando el rango de precios o quitando algunos filtros de comodidades para ver más opciones en la zona."
              href="/propiedades"
              cta="Ver todos los alquileres"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-4">
      <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
        <SearchX className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-500 max-w-md mx-auto">{text}</p>
      <Link
        href={href}
        className="inline-block text-xs font-bold px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl shadow-sm transition"
      >
        {cta}
      </Link>
    </div>
  );
}

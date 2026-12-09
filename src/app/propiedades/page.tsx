import type { Metadata } from 'next';
import Link from 'next/link';
import { List, Map as MapIcon, SearchX, SlidersHorizontal } from 'lucide-react';
import { searchProperties } from '@/actions/properties';
import { getProvincias } from '@/actions/locations';
import { PropertyCard } from '@/components/properties/property-card';
import { FilterSidebar } from '@/components/search/filter-sidebar';
import { GeoSelector } from '@/components/search/geo-selector';
import { Pagination } from '@/components/search/pagination';
import { ResultsMap, type MapListing } from '@/components/location/results-map';
import { propertyFilterSchema } from '@/lib/validations/property';
import { formatCurrency } from '@/lib/utils';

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

const MAP_LIMIT = 200;

export default async function PropiedadesPage({ searchParams }: PropiedadesPageProps) {
  const resolvedParams = await searchParams;

  // Solo parámetros de un valor (string); el resto se ignora
  const params = Object.fromEntries(
    Object.entries(resolvedParams).filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== '')
  );
  const isMapView = params.vista === 'mapa';

  const parsed = propertyFilterSchema.safeParse({
    ...params,
    ...(isMapView ? { soloConUbicacion: true, limit: MAP_LIMIT, page: 1 } : {}),
  });
  const filters = parsed.success ? parsed.data : propertyFilterSchema.parse({});

  const [provincias, searchResult] = await Promise.all([getProvincias(), searchProperties(filters)]);
  const { properties, totalCount, page: currentPage, totalPages } = searchResult;

  const queryWithout = (keys: string[], extra: Record<string, string> = {}) => {
    const q = new URLSearchParams(params);
    keys.forEach((k) => q.delete(k));
    Object.entries(extra).forEach(([k, v]) => q.set(k, v));
    const s = q.toString();
    return s ? `/propiedades?${s}` : '/propiedades';
  };
  const listHref = queryWithout(['vista', 'latMin', 'latMax', 'lngMin', 'lngMax']);
  const mapHref = queryWithout(['page'], { vista: 'mapa' });
  const hasAreaFilter = params.latMin != null;
  const activeFilters = FILTER_KEYS.filter((k) => params[k]).length;

  const mapListings: MapListing[] = isMapView
    ? properties
        .filter((p) => p.latitud != null && p.longitud != null)
        .map((p) => {
          const portada = p.propiedad_fotos?.find((f) => f.es_portada) || p.propiedad_fotos?.[0];
          return {
            id: p.id,
            titulo: p.titulo,
            precioTexto: formatCurrency(p.precio_mensual, p.moneda),
            ubicacion: [p.barrios?.nombre, p.localidades?.nombre].filter(Boolean).join(', '),
            lat: Number(p.latitud),
            lng: Number(p.longitud),
            foto: portada?.storage_path ?? null,
          };
        })
    : [];

  const filterSidebar = (
    <FilterSidebar
      key={new URLSearchParams(Object.entries(params).filter(([k]) => k !== 'page')).toString()}
    />
  );

  const toggleClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition ${
      active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
    }`;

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
            {isMapView ? (
              <>
                <span className="font-semibold text-slate-800">{mapListings.length}</span> propiedades en el mapa
                {totalCount > MAP_LIMIT && ` (mostrando las ${MAP_LIMIT} más recientes; acercá el mapa para ver más)`}.
              </>
            ) : (
              <>
                Se encontraron <span className="font-semibold text-slate-800">{totalCount}</span> propiedades.
              </>
            )}
            {hasAreaFilter && (
              <>
                {' '}
                <Link href={queryWithout(['latMin', 'latMax', 'lngMin', 'lngMax'])} className="font-semibold text-orange-700 hover:underline">
                  Quitar filtro de zona
                </Link>
              </>
            )}
          </p>
        </div>

        <nav aria-label="Tipo de vista" className="inline-flex p-1 rounded-xl bg-slate-100 self-start sm:self-auto">
          <Link href={listHref} aria-current={!isMapView ? 'page' : undefined} className={toggleClass(!isMapView)}>
            <List className="w-4 h-4" aria-hidden="true" />
            Lista
          </Link>
          <Link href={mapHref} aria-current={isMapView ? 'page' : undefined} className={toggleClass(isMapView)}>
            <MapIcon className="w-4 h-4" aria-hidden="true" />
            Mapa
          </Link>
        </nav>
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
          {isMapView ? (
            mapListings.length > 0 || hasAreaFilter ? (
              <ResultsMap
                listings={mapListings}
                initialBounds={
                  hasAreaFilter && filters.latMin != null && filters.latMax != null && filters.lngMin != null && filters.lngMax != null
                    ? { latMin: filters.latMin, latMax: filters.latMax, lngMin: filters.lngMin, lngMax: filters.lngMax }
                    : undefined
                }
              />
            ) : (
              <EmptyState
                title="Todavía no hay avisos con ubicación para estos filtros"
                text="Probá con la vista de lista: ahí aparecen también los avisos que no cargaron su ubicación en el mapa."
                href={listHref}
                cta="Ver como lista"
              />
            )
          ) : properties.length > 0 ? (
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

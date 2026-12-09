'use client';

import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import type { MapBounds, MapListing } from './results-map-inner';

const ResultsMapInner = dynamic(() => import('./results-map-inner'), {
  ssr: false,
  loading: () => <div className="h-[70vh] min-h-[420px] w-full rounded-2xl bg-slate-100 animate-pulse" aria-hidden="true" />,
});

export type { MapListing };

/** Vista de mapa del listado: precios como marcadores y "Buscar en esta zona". */
export function ResultsMap({ listings, initialBounds }: { listings: MapListing[]; initialBounds?: MapBounds }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const searchArea = (b: MapBounds) => {
    const params = new URLSearchParams(searchParams.toString());
    // Al buscar por zona dejamos de filtrar por provincia/localidad/barrio: manda el mapa
    ['provinciaId', 'localidadId', 'barrioId', 'page'].forEach((k) => params.delete(k));
    params.set('latMin', b.latMin.toFixed(5));
    params.set('latMax', b.latMax.toFixed(5));
    params.set('lngMin', b.lngMin.toFixed(5));
    params.set('lngMax', b.lngMax.toFixed(5));
    params.set('vista', 'mapa');
    router.push(`/propiedades?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-2">
      <ResultsMapInner listings={listings} initialBounds={initialBounds} onSearchArea={searchArea} />
      <p className="text-xs text-slate-500">
        Mostramos solo los avisos que tienen ubicación cargada. En los que no muestran la dirección exacta, el precio
        aparece en la zona aproximada.
      </p>
    </div>
  );
}

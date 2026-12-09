'use client';

import dynamic from 'next/dynamic';
import { APPROX_RADIUS_METERS } from '@/lib/location';

const LeafletMap = dynamic(() => import('./leaflet-map'), {
  ssr: false,
  loading: () => <div className="h-full w-full rounded-2xl bg-slate-100 animate-pulse" aria-hidden="true" />,
});

interface PropertyLocationMapProps {
  lat: number;
  lng: number;
  /** false: las coordenadas ya vienen redondeadas desde la base; se muestra un círculo, no un pin. */
  exacta: boolean;
}

/** Mapa de solo lectura para la ficha de la propiedad. */
export function PropertyLocationMap({ lat, lng, exacta }: PropertyLocationMapProps) {
  return (
    <LeafletMap
      className="h-64 sm:h-80 w-full"
      ariaLabel={exacta ? 'Mapa con la ubicación de la propiedad' : 'Mapa con la zona aproximada de la propiedad'}
      center={[lat, lng]}
      zoom={exacta ? 16 : 15}
      marker={[lat, lng]}
      approxRadiusMeters={exacta ? undefined : APPROX_RADIUS_METERS}
    />
  );
}

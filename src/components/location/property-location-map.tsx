import { GoogleMapEmbed } from './google-map-embed';

interface PropertyLocationMapProps {
  lat: number;
  lng: number;
  /** false: las coordenadas ya vienen redondeadas desde la base (zona aproximada). */
  exacta: boolean;
}

/** Mapa de solo lectura para la ficha de la propiedad. */
export function PropertyLocationMap({ lat, lng, exacta }: PropertyLocationMapProps) {
  return (
    <GoogleMapEmbed
      lat={lat}
      lng={lng}
      zoom={exacta ? 16 : 15}
      title={exacta ? 'Mapa con la ubicación de la propiedad' : 'Mapa con la zona aproximada de la propiedad'}
    />
  );
}

// Geocodificación con Photon (https://photon.komoot.io): buscador gratuito basado en OpenStreetMap,
// sin API key y pensado para autocompletar. Se llama desde el navegador (CSP: connect-src).

import { ARGENTINA_BOUNDS } from '@/lib/location';

const PHOTON_URL = 'https://photon.komoot.io';
const BBOX = `${ARGENTINA_BOUNDS.minLng},${ARGENTINA_BOUNDS.minLat},${ARGENTINA_BOUNDS.maxLng},${ARGENTINA_BOUNDS.maxLat}`;

export interface GeoSuggestion {
  id: string;
  /** Línea principal: calle y altura, o nombre del lugar. */
  title: string;
  /** Línea secundaria: barrio, ciudad, provincia. */
  subtitle: string;
  /** Texto que se guarda como dirección. */
  address: string;
  lat: number;
  lng: number;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
}

function toSuggestion(f: PhotonFeature): GeoSuggestion | null {
  const p = f.properties;
  if (p.countrycode && p.countrycode.toUpperCase() !== 'AR') return null;

  const street = p.street ? `${p.street}${p.housenumber ? ` ${p.housenumber}` : ''}` : '';
  const title = street || p.name || '';
  if (!title) return null;

  const city = p.city || p.county || '';
  const subtitle = [p.district || p.locality, city, p.state].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');
  const [lng, lat] = f.geometry.coordinates;

  return {
    id: `${p.osm_type ?? ''}${p.osm_id ?? `${lat},${lng}`}`,
    title,
    subtitle,
    address: [title, city].filter(Boolean).join(', '),
    lat,
    lng,
  };
}

/** Sugerencias para lo que el usuario va escribiendo. `near` sesga los resultados hacia esa zona. */
export async function searchAddresses(
  query: string,
  { near, signal, limit = 6 }: { near?: { lat: number; lng: number }; signal?: AbortSignal; limit?: number } = {}
): Promise<GeoSuggestion[]> {
  const params = new URLSearchParams({ q: query, limit: String(limit + 4), bbox: BBOX });
  if (near) {
    params.set('lat', String(near.lat));
    params.set('lon', String(near.lng));
  }
  const res = await fetch(`${PHOTON_URL}/api/?${params}`, { signal });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  const data: { features: PhotonFeature[] } = await res.json();

  const seen = new Set<string>();
  return data.features
    .map(toSuggestion)
    .filter((s): s is GeoSuggestion => !!s && !seen.has(s.address) && !!seen.add(s.address))
    .slice(0, limit);
}

/** Dirección más cercana a un punto (cuando el usuario elige en el mapa). */
export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal): Promise<GeoSuggestion | null> {
  const res = await fetch(`${PHOTON_URL}/reverse?lat=${lat}&lon=${lng}&limit=1`, { signal });
  if (!res.ok) return null;
  const data: { features: PhotonFeature[] } = await res.json();
  return data.features[0] ? toSuggestion(data.features[0]) : null;
}

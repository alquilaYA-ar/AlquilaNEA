'use client';

// Mapa de resultados. Se carga solo en el cliente (next/dynamic con ssr: false).
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_MAP_CENTER } from '@/lib/location';

export interface MapListing {
  id: string;
  titulo: string;
  precioTexto: string;
  ubicacion: string;
  lat: number;
  lng: number;
  foto: string | null;
}

export interface MapBounds {
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

interface Props {
  listings: MapListing[];
  initialBounds?: MapBounds;
  onSearchArea: (bounds: MapBounds) => void;
}

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

function priceIcon(text: string) {
  const safe = text.replace(/[<>&"]/g, '');
  return L.divIcon({
    className: '',
    html: `<span style="display:inline-block;transform:translate(-50%,-100%);white-space:nowrap;background:#ea580c;color:#fff;font:700 12px system-ui,sans-serif;padding:4px 8px;border-radius:9999px;box-shadow:0 2px 6px rgba(0,0,0,.3);border:2px solid #fff">${safe}</span>`,
    iconSize: [0, 0],
  });
}

function FitToContent({ listings, initialBounds }: { listings: MapListing[]; initialBounds?: MapBounds }) {
  const map = useMap();
  useEffect(() => {
    if (initialBounds) {
      map.fitBounds([
        [initialBounds.latMin, initialBounds.lngMin],
        [initialBounds.latMax, initialBounds.lngMax],
      ]);
    } else if (listings.length > 0) {
      map.fitBounds(L.latLngBounds(listings.map((l) => [l.lat, l.lng] as [number, number])), { padding: [40, 40], maxZoom: 15 });
    }
    // Solo al montar: después el usuario mueve el mapa libremente
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function TrackMoves({ onMoved }: { onMoved: (b: MapBounds) => void }) {
  const map = useMapEvents({
    moveend: () => {
      const b = map.getBounds();
      onMoved({ latMin: b.getSouth(), latMax: b.getNorth(), lngMin: b.getWest(), lngMax: b.getEast() });
    },
  });
  return null;
}

export default function ResultsMapInner({ listings, initialBounds, onSearchArea }: Props) {
  const [moved, setMoved] = useState<MapBounds | null>(null);
  const [ready, setReady] = useState(false);
  const icons = useMemo(() => new Map(listings.map((l) => [l.id, priceIcon(l.precioTexto)])), [listings]);

  return (
    <div className="relative h-[70vh] min-h-[420px] w-full">
      <MapContainer
        center={DEFAULT_MAP_CENTER}
        zoom={12}
        className="h-full w-full rounded-2xl z-0"
        whenReady={() => setTimeout(() => setReady(true), 600)}
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} subdomains="abcd" maxZoom={19} />
        <FitToContent listings={listings} initialBounds={initialBounds} />
        <TrackMoves onMoved={(b) => ready && setMoved(b)} />
        {listings.map((l) => (
          <Marker key={l.id} position={[l.lat, l.lng]} icon={icons.get(l.id)} title={`${l.titulo} - ${l.precioTexto}`}>
            <Popup>
              <Link href={`/propiedad/${l.id}`} className="block w-56 no-underline text-slate-900">
                {l.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.foto} alt="" className="w-full h-28 object-cover rounded-lg mb-2" loading="lazy" />
                )}
                <span className="block font-bold text-sm leading-snug">{l.titulo}</span>
                <span className="block text-orange-700 font-extrabold mt-1">{l.precioTexto} / mes</span>
                <span className="block text-xs text-slate-500 mt-0.5">{l.ubicacion}</span>
              </Link>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {moved && (
        <button
          type="button"
          onClick={() => {
            onSearchArea(moved);
            setMoved(null);
          }}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] px-4 py-2 rounded-full bg-white text-slate-900 text-sm font-bold shadow-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
        >
          Buscar en esta zona
        </button>
      )}
    </div>
  );
}

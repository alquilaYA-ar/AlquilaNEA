'use client';

// Mapa Leaflet. Se importa SOLO con next/dynamic({ ssr: false }) porque Leaflet usa `window`.
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from 'react-leaflet';

// Pin propio (divIcon) para no depender de las imágenes por defecto de Leaflet.
const pinIcon = L.divIcon({
  className: '',
  html: `<svg width="32" height="42" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 0C7.2 0 0 7.2 0 16c0 12 16 26 16 26s16-14 16-26C32 7.2 24.8 0 16 0z" fill="#ea580c"/><circle cx="16" cy="16" r="6" fill="#fff"/></svg>`,
  iconSize: [32, 42],
  iconAnchor: [16, 42],
});

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

export interface LeafletMapProps {
  center: [number, number];
  zoom: number;
  /** Punto marcado (pin). */
  marker?: [number, number] | null;
  /** Si se pasa, en lugar del pin se dibuja un círculo de ese radio (ubicación aproximada). */
  approxRadiusMeters?: number;
  /** Modo edición: click en el mapa o arrastrar el pin cambia la ubicación. */
  onPick?: (lat: number, lng: number) => void;
  className?: string;
  ariaLabel: string;
}

function Recenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.6 });
  }, [map, center, zoom]);
  return null;
}

function ClickToPick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function LeafletMap({ center, zoom, marker, approxRadiusMeters, onPick, className, ariaLabel }: LeafletMapProps) {
  return (
    <div className={className} role="region" aria-label={ariaLabel}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full rounded-2xl z-0"
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} subdomains="abcd" maxZoom={19} />
        <Recenter center={center} zoom={zoom} />
        {onPick && <ClickToPick onPick={onPick} />}

        {marker && approxRadiusMeters ? (
          <Circle
            center={marker}
            radius={approxRadiusMeters}
            pathOptions={{ color: '#ea580c', fillColor: '#f97316', fillOpacity: 0.2, weight: 2 }}
          />
        ) : marker ? (
          <Marker
            position={marker}
            icon={pinIcon}
            draggable={!!onPick}
            keyboard={false}
            eventHandlers={
              onPick
                ? {
                    dragend: (e) => {
                      const { lat, lng } = (e.target as L.Marker).getLatLng();
                      onPick(lat, lng);
                    },
                  }
                : undefined
            }
          />
        ) : null}
      </MapContainer>
    </div>
  );
}

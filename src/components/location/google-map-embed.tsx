import { ExternalLink } from 'lucide-react';

interface GoogleMapEmbedProps {
  lat: number;
  lng: number;
  /** Más cerca para la dirección exacta, más lejos para la zona aproximada. */
  zoom?: number;
  title: string;
  className?: string;
}

/**
 * Mapa de Google incrustado (iframe), sin API key ni JavaScript propio.
 * Solo muestra un punto: para elegirlo se usa el buscador de direcciones.
 */
export function GoogleMapEmbed({ lat, lng, zoom = 16, title, className = 'h-64 sm:h-80' }: GoogleMapEmbedProps) {
  const coords = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  const embedUrl = `https://maps.google.com/maps?q=${coords}&z=${zoom}&hl=es&output=embed`;
  const openUrl = `https://www.google.com/maps/search/?api=1&query=${coords}`;

  return (
    <div className="space-y-2">
      <iframe
        src={embedUrl}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className={`w-full rounded-2xl border border-slate-200 bg-slate-100 ${className}`}
      />
      <a
        href={openUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 hover:underline"
      >
        Abrir en Google Maps
        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="sr-only">(se abre en otra pestaña)</span>
      </a>
    </div>
  );
}

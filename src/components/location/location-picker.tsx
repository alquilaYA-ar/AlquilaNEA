'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { searchAddresses, reverseGeocode, type GeoSuggestion } from '@/lib/geocoding';
import { ARGENTINA_BOUNDS } from '@/lib/location';
import { GoogleMapEmbed } from './google-map-embed';

export interface LocationValue {
  direccion: string;
  lat: number | null;
  lng: number | null;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  exacta: boolean;
  onExactaChange: (exacta: boolean) => void;
  /** "Localidad, Provincia" elegida en el formulario: sesga las sugerencias hacia esa zona. */
  contextLabel?: string;
}

const MIN_CHARS = 3;
const DEBOUNCE_MS = 350;

function insideArgentina(lat: number, lng: number) {
  return (
    lat >= ARGENTINA_BOUNDS.minLat && lat <= ARGENTINA_BOUNDS.maxLat &&
    lng >= ARGENTINA_BOUNDS.minLng && lng <= ARGENTINA_BOUNDS.maxLng
  );
}

export function LocationPicker({ value, onChange, exacta, onExactaChange, contextLabel }: LocationPickerProps) {
  const uid = useId();
  const inputId = `${uid}-direccion`;
  const listId = `${uid}-sugerencias`;

  const [query, setQuery] = useState(value.direccion);
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [near, setNear] = useState<{ lat: number; lng: number } | undefined>(undefined);

  const skipNextSearch = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const hasPin = value.lat != null && value.lng != null;

  // Al elegir localidad en el formulario: sesgar las sugerencias hacia esa zona
  useEffect(() => {
    if (!contextLabel) return;
    const controller = new AbortController();
    searchAddresses(`${contextLabel}, Argentina`, { signal: controller.signal, limit: 1 })
      .then(([place]) => {
        if (place) setNear({ lat: place.lat, lng: place.lng });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [contextLabel]);

  // Autocompletado con debounce
  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }
    const text = query.trim();
    if (text.length < MIN_CHARS) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const q = contextLabel && !text.toLowerCase().includes(contextLabel.split(',')[0].toLowerCase())
          ? `${text}, ${contextLabel}`
          : text;
        const results = await searchAddresses(q, { near, signal: controller.signal });
        setSuggestions(results);
        setOpen(true);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([]);
          setMessage('No pudimos buscar direcciones. Probá de nuevo en unos segundos.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, contextLabel, near]);

  const selectSuggestion = (s: GeoSuggestion) => {
    skipNextSearch.current = true;
    setQuery(s.address);
    setOpen(false);
    setSuggestions([]);
    setMessage(null);
    onChange({ direccion: s.address, lat: s.lat, lng: s.lng });
  };

  // "Usar mi ubicación": guarda el punto y busca la dirección que le corresponde
  const pickPoint = useCallback(
    async (lat: number, lng: number) => {
      if (!insideArgentina(lat, lng)) {
        setMessage('La ubicación tiene que estar en Argentina.');
        return;
      }
      setMessage(null);
      onChange({ direccion: query, lat, lng });

      reverseAbortRef.current?.abort();
      const controller = new AbortController();
      reverseAbortRef.current = controller;
      try {
        const place = await reverseGeocode(lat, lng, controller.signal);
        if (place) {
          skipNextSearch.current = true;
          setQuery(place.address);
          onChange({ direccion: place.address, lat, lng });
        }
      } catch {
        /* sin dirección: queda el punto marcado y lo que haya escrito el usuario */
      }
    },
    [onChange, query]
  );

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage('Tu navegador no permite obtener la ubicación.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        pickPoint(coords.latitude, coords.longitude);
      },
      () => {
        setLocating(false);
        setMessage('No pudimos obtener tu ubicación. Buscá la dirección.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const clearLocation = () => {
    skipNextSearch.current = true;
    setQuery('');
    onChange({ direccion: '', lat: null, lng: null });
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={inputId} className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
          Dirección
        </label>
        <p id={`${inputId}-ayuda`} className="text-xs text-slate-500 mb-2">
          Escribí la calle y la altura y elegí una de las sugerencias.
        </p>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open && suggestions.length > 0}
            aria-controls={listId}
            aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
            aria-describedby={`${inputId}-ayuda`}
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            placeholder="Ej: Junín 945…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onChange({ ...value, direccion: e.target.value });
            }}
            onKeyDown={onKeyDown}
            onFocus={() => suggestions.length > 0 && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-9 py-2.5 text-sm"
          />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" aria-hidden="true" />
          )}

          {open && suggestions.length > 0 && (
            <ul
              id={listId}
              role="listbox"
              aria-label="Sugerencias de direcciones"
              className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden max-h-72 overflow-y-auto"
            >
              {suggestions.map((s, i) => (
                <li
                  key={s.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  onMouseDown={(e) => {
                    e.preventDefault(); // que el blur del input no cierre la lista antes del click
                    selectSuggestion(s);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`flex items-start gap-2 px-3 py-2.5 cursor-pointer text-sm ${
                    i === activeIndex ? 'bg-orange-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <MapPin className="w-4 h-4 mt-0.5 text-orange-600 shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-800 truncate">{s.title}</span>
                    {s.subtitle && <span className="block text-xs text-slate-500 truncate">{s.subtitle}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {open && !loading && suggestions.length === 0 && query.trim().length >= MIN_CHARS && (
            <p className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg px-3 py-2.5 text-sm text-slate-600">
              No encontramos esa dirección. Probá sin el barrio o con una calle cercana.
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60 cursor-pointer"
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />}
          {locating ? 'Buscando tu ubicación…' : 'Estoy en la propiedad: usar mi ubicación'}
        </button>
        {hasPin && (
          <button
            type="button"
            onClick={clearLocation}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            Quitar ubicación
          </button>
        )}
      </div>

      {hasPin ? (
        <GoogleMapEmbed
          lat={value.lat as number}
          lng={value.lng as number}
          zoom={17}
          title="Vista previa de la ubicación elegida"
        />
      ) : (
        <p className="text-xs text-slate-500">
          Cuando elijas una dirección, te mostramos el punto en el mapa para que lo confirmes.
        </p>
      )}

      {message && (
        <p className="text-xs text-red-600" role="alert">
          {message}
        </p>
      )}

      <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
        <input
          type="checkbox"
          checked={exacta}
          onChange={(e) => onExactaChange(e.target.checked)}
          className="mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
        />
        <span className="text-sm">
          <span className="block font-semibold text-slate-800">Mostrar la dirección exacta en el aviso</span>
          <span className="block text-xs text-slate-500">
            Si no la marcás, mostramos solo la zona aproximada (unas 4 cuadras) y la altura redondeada, por ejemplo
            &ldquo;Junín al 900&rdquo;. Recomendado por seguridad.
          </span>
        </span>
      </label>
    </div>
  );
}

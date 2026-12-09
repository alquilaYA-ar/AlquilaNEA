// Reglas de ubicación compartidas por cliente y servidor.

/** Límites aproximados de Argentina (también validados en la base con un CHECK). */
export const ARGENTINA_BOUNDS = { minLat: -56, maxLat: -21, minLng: -74, maxLng: -53 } as const;

/** Centro por defecto del mapa: Corrientes / Resistencia (NEA). */
export const DEFAULT_MAP_CENTER: [number, number] = [-27.47, -58.88];

/** Tamaño de la grilla para ubicaciones aproximadas (~450 m) y radio del círculo que se muestra. */
const APPROX_GRID_DEGREES = 0.004;
export const APPROX_RADIUS_METERS = 450;

/**
 * Redondea coordenadas a una grilla fija. Se usa en el SERVIDOR antes de guardar cuando el
 * anunciante no quiere mostrar la ubicación exacta: la base nunca recibe las coordenadas reales.
 * Una grilla fija (en vez de ruido aleatorio) evita que promediando varias lecturas se llegue al punto real.
 */
export function approximateCoordinates(lat: number, lng: number): { lat: number; lng: number } {
  const snap = (v: number) => Number((Math.round(v / APPROX_GRID_DEGREES) * APPROX_GRID_DEGREES).toFixed(6));
  return { lat: snap(lat), lng: snap(lng) };
}

/**
 * Para direcciones no exactas reemplaza la altura por la centena ("Junín 945" → "Junín al 900"),
 * como se usa en los avisos de alquiler en Argentina.
 */
export function approximateStreetAddress(direccion: string): string {
  // La altura es el ÚLTIMO número antes de una coma o del final ("25 de Mayo 1530, Corrientes").
  return direccion.replace(/^(.*\D)(\d{1,5})(\s*(?:,.*)?)$/, (_m, calle: string, altura: string, resto: string) => {
    const base = calle.replace(/\s+al\s*$/i, '').trim();
    const centena = Math.floor(Number(altura) / 100) * 100;
    return (centena > 0 ? `${base} al ${centena}${resto}` : `${base}${resto}`).trim();
  });
}

/**
 * Mapa base (imágenes del fondo). OpenStreetMap estándar: gratis y sin API key, con atribución
 * obligatoria y uso moderado (https://operations.osmfoundation.org/policies/tiles/).
 * Si el tráfico crece, cambiar a un proveedor con clave (ej. MapTiler) editando SOLO esto
 * y el img-src de la CSP en next.config.ts.
 */
export const MAP_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 19,
} as const;

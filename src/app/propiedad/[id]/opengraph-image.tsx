import { ImageResponse } from 'next/og';
import { getPropertyById } from '@/actions/properties';
import { formatCurrency } from '@/lib/utils';
import BrandOpenGraphImage from '../../opengraph-image';

export const alt = 'Propiedad en alquiler en AlquilaNEA';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/**
 * Descarga la portada y la devuelve como data URL. Satori no soporta WebP y
 * falla toda la imagen si la URL remota da error, así que validamos antes y
 * si algo sale mal devolvemos null (se usa el degradé de marca).
 */
async function loadCoverAsDataUrl(src: string | undefined): Promise<string | null> {
  if (!src || !/^https:\/\//i.test(src)) return null;
  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!SUPPORTED_IMAGE_TYPES.includes(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) return null;
    return `data:${type};base64,${Buffer.from(buf).toString('base64')}`;
  } catch {
    return null;
  }
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export default async function PropertyOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = await getPropertyById(id).catch(() => null);

  if (!property) {
    return BrandOpenGraphImage();
  }

  const fotos = [...(property.propiedad_fotos || [])].sort((a, b) => a.orden - b.orden);
  const portada = fotos.find((f) => f.es_portada) || fotos[0];
  const cover = await loadCoverAsDataUrl(portada?.storage_path);

  const precio = formatCurrency(property.precio_mensual, property.moneda);
  const ubicacion = [property.barrios?.nombre, property.localidades?.nombre, property.provincias?.nombre]
    .filter(Boolean)
    .join(', ');
  const isDuenoDirecto = property.profiles?.tipo_anunciante === 'dueno_directo';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #9a3412 100%)',
          color: '#ffffff',
        }}
      >
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img
            src={cover}
            width={1200}
            height={630}
            style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 630, objectFit: 'cover' }}
          />
        )}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: 'flex',
            background: cover
              ? 'linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.15) 35%, rgba(15,23,42,0.85) 72%, rgba(15,23,42,0.97) 100%)'
              : 'linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.35) 100%)',
          }}
        />

        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '56px 72px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'linear-gradient(45deg, #1d4ed8, #ea580c)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                  fontWeight: 900,
                }}
              >
                AN
              </div>
              <div style={{ display: 'flex', fontSize: 32, fontWeight: 900, letterSpacing: -1 }}>
                Alquila<span style={{ color: '#fb923c' }}>NEA</span>
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                padding: '10px 22px',
                borderRadius: 999,
                fontSize: 24,
                fontWeight: 800,
                background: isDuenoDirecto ? '#ea580c' : '#1e3a8a',
                border: isDuenoDirecto ? '2px solid #fb923c' : '2px solid #3b82f6',
              }}
            >
              {isDuenoDirecto ? 'Dueño directo' : 'Inmobiliaria'}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                display: 'block',
                fontSize: 56,
                fontWeight: 900,
                lineHeight: 1.12,
                letterSpacing: -1.2,
                maxWidth: 1056,
                lineClamp: 2,
                overflow: 'hidden',
              }}
            >
              {truncate(property.titulo, 90)}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <span style={{ fontSize: 52, fontWeight: 900, color: '#fb923c' }}>{precio}</span>
              <span style={{ fontSize: 30, fontWeight: 700, color: '#fed7aa' }}>/ mes</span>
            </div>
            {ubicacion && (
              <div style={{ display: 'flex', fontSize: 28, color: '#e2e8f0', fontWeight: 600 }}>
                {truncate(ubicacion, 80)}
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}

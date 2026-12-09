import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Bed,
  Bath,
  Car,
  Sparkles,
  Building2,
  UserCheck,
  MessageCircle,
  MapPin,
  PawPrint,
  Wind,
  Waves,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  BadgeCheck,
  ShieldCheck,
  Sofa,
  Wallet,
  FileText,
} from 'lucide-react';
import { getPropertyById } from '@/actions/properties';
import { formatCurrency, buildWhatsAppLink, getSiteUrl, safeJsonLd } from '@/lib/utils';

import { PropertyGallery } from '@/components/properties/property-gallery';
import { TrackPropertyView } from '@/components/properties/track-view';
import { PropertyLocationMap } from '@/components/location/property-location-map';
import { ShareButton } from '@/components/properties/share-button';
import { ReportButton } from '@/components/properties/report-button';
import { GARANTIAS_LABELS, type Garantia } from '@/lib/validations/property';
import { timeAgo } from '@/lib/dates';

// ISR: cada ficha de propiedad se cachea 60 segundos.
export const revalidate = 60;

interface PropiedadDetallePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PropiedadDetallePageProps): Promise<Metadata> {
  try {
    const { id } = await params;
    const property = await getPropertyById(id);

    if (!property) {
      return {
        title: 'Propiedad no encontrada | AlquilaNEA',
      };
    }

    const siteUrl = getSiteUrl();
    const ubicacion = [
      property.barrios?.nombre,
      property.localidades?.nombre,
      property.provincias?.nombre,
    ]
      .filter(Boolean)
      .join(', ');

    const title = `${property.titulo} - ${formatCurrency(property.precio_mensual, property.moneda)} | AlquilaNEA`;
    const description = `Alquiler en ${ubicacion}. ${property.ambientes} amb., ${property.dormitorios} dorm., ${property.banos} baños. Contacto directo por WhatsApp en AlquilaNEA.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${siteUrl}/propiedad/${property.id}`,
        siteName: 'AlquilaNEA',
        locale: 'es_AR',
        type: 'article',
        // La imagen la genera src/app/propiedad/[id]/opengraph-image.tsx (foto + precio + ubicación)
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
    };
  } catch (err) {
    console.error('generateMetadata error:', err);
    return {
      title: 'Propiedad | AlquilaNEA',
    };
  }
}

export default async function PropiedadDetallePage({ params }: PropiedadDetallePageProps) {
  const { id } = await params;
  let property: Awaited<ReturnType<typeof getPropertyById>> = null;

  try {
    property = await getPropertyById(id);
  } catch (err) {
    console.error('PropiedadDetallePage getPropertyById error:', err);
  }

  if (!property) {
    notFound();
  }

  const isDuenoDirecto = property.profiles?.tipo_anunciante === 'dueno_directo';
  const fotos = property.propiedad_fotos || [];
  const portada = fotos.find((f) => f.es_portada) || fotos[0];
  const mainImageUrl =
    portada?.storage_path ||
    '/placeholder-property.svg';

  const whatsappNumber = property.profiles?.whatsapp || '';
  const siteUrl = getSiteUrl();
  const propertyUrl = `${siteUrl}/propiedad/${property.id}`;
  const whatsappLink = buildWhatsAppLink(
    whatsappNumber,
    property.titulo,
    property.precio_mensual,
    propertyUrl
  );

  const ubicacionTexto = [
    property.barrios?.nombre,
    property.localidades?.nombre,
    property.provincias?.nombre,
  ].filter(Boolean).join(', ');

  const hasCoords = property.latitud != null && property.longitud != null;
  const garantias = property.garantias ?? [];
  const hasRequirements =
    garantias.length > 0 || property.deposito_meses != null || property.duracion_contrato_meses != null || !!property.amoblado;

  const listingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.titulo,
    description: property.descripcion,
    url: propertyUrl,
    image: mainImageUrl,
    datePosted: property.created_at,
    offers: {
      '@type': 'Offer',
      price: property.precio_mensual,
      priceCurrency: property.moneda || 'ARS',
      availability:
        property.estado === 'activa'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: property.localidades?.nombre,
      addressRegion: property.provincias?.nombre,
      addressCountry: 'AR',
      ...(property.direccion_calle && property.mostrar_direccion_exacta ? { streetAddress: property.direccion_calle } : {}),
    },
    ...(hasCoords && property.mostrar_direccion_exacta
      ? { geo: { '@type': 'GeoCoordinates', latitude: Number(property.latitud), longitude: Number(property.longitud) } }
      : {}),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(listingJsonLd) }}
      />
      {/* Contador de visitas en segundo plano */}
      <TrackPropertyView propertyId={property.id} />

      {/* Botón Volver */}
      <Link
        href="/propiedades"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Volver a los resultados de búsqueda</span>
      </Link>

      {/* CABECERA: TÍTULO, BADGES Y PRECIO */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="space-y-3 max-w-3xl">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {isDuenoDirecto ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-600 text-white shadow-sm">
                <UserCheck className="w-4 h-4" />
                Dueño Directo (Sin Comisión Inmobiliaria)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-900 text-white shadow-sm">
                <Building2 className="w-4 h-4" />
                Inmobiliaria: {property.profiles?.nombre_inmobiliaria || 'Profesional'}
              </span>
            )}

            {property.destacada && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400 text-amber-950 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 fill-amber-950" />
                Destacada
              </span>
            )}

            {property.profiles?.verificado && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Anunciante verificado
              </span>
            )}

            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 capitalize">
              {property.tipo_inmueble}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
            {property.titulo}
          </h1>

          <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm font-medium text-slate-500">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>{ubicacionTexto}</span>
            {property.direccion_calle && (
              <span className="text-slate-500">• {property.direccion_calle}</span>
            )}
            <span className="text-slate-500">• Publicado {timeAgo(property.created_at)}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <ShareButton
              url={`${getSiteUrl()}/propiedad/${property.id}`}
              title={property.titulo}
              text={`${property.titulo} - ${formatCurrency(property.precio_mensual, property.moneda)} / mes en AlquilaNEA`}
            />
            <ReportButton propertyId={property.id} />
          </div>
        </div>

        {/* Precio Destacado */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/90 text-right min-w-[240px]">
          <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">
            Alquiler Mensual
          </span>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">
            {formatCurrency(property.precio_mensual, property.moneda)}
          </div>
          <p className="text-xs font-semibold mt-1">
            {property.expensas_incluidas ? (
              <span className="text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-md inline-block mt-1">
                ✓ Expensas Incluidas
              </span>
            ) : (
              <span className="text-slate-600">
                + {formatCurrency(property.expensas_monto, property.moneda)} expensas
              </span>
            )}
          </p>
        </div>
      </div>

      {/* GALERÍA DE FOTOS INTERACTIVA CON LIGHTBOX */}
      <PropertyGallery fotos={fotos} titulo={property.titulo} />

      {/* DETALLE Y CONTACTO (2 COLUMNAS) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Columna Izquierda: Ficha Técnica y Descripción */}
        <div className="lg:col-span-2 space-y-8">
          {/* Amenities / Resumen Rápido */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
              Características Principales
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-slate-700">
              <div className="flex items-center gap-2">
                <Bed className="w-5 h-5 text-emerald-600" />
                <div>
                  <div className="font-bold text-slate-900">{property.ambientes} Ambientes</div>
                  <div className="text-xs text-slate-500">{property.dormitorios} Dormitorios</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Bath className="w-5 h-5 text-emerald-600" />
                <div>
                  <div className="font-bold text-slate-900">{property.banos} Baños</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Car className="w-5 h-5 text-emerald-600" />
                <div>
                  <div className="font-bold text-slate-900">
                    {property.cochera ? 'Con Cochera' : 'Sin cochera'}
                  </div>
                  <div className="text-xs text-slate-500">Espacio para auto</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <PawPrint className="w-5 h-5 text-emerald-600" />
                <div>
                  <div className="font-bold text-slate-900">
                    {property.acepta_mascotas ? 'Acepta Mascotas' : 'Sin mascotas'}
                  </div>
                  <div className="text-xs text-slate-500">Política de mascotas</div>
                </div>
              </div>
            </div>
          </div>

          {/* Comodidades Adicionales */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
              Comodidades y Servicios
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs sm:text-sm text-slate-700">
              {property.terraza_balcon && (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Balcón / Terraza</span>
                </div>
              )}
              {property.patio && (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Patio / Jardín</span>
                </div>
              )}
              {property.aire_acondicionado && (
                <div className="flex items-center gap-2">
                  <Wind className="w-4 h-4 text-emerald-600" />
                  <span>Aire Acondicionado</span>
                </div>
              )}
              {property.pileta && (
                <div className="flex items-center gap-2">
                  <Waves className="w-4 h-4 text-emerald-600" />
                  <span>Pileta / Piscina</span>
                </div>
              )}
              {property.expensas_incluidas && (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Expensas bonificadas</span>
                </div>
              )}
            </div>
          </div>

          {/* Requisitos del alquiler */}
          {hasRequirements && (
            <section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm" aria-labelledby="requisitos-titulo">
              <h2 id="requisitos-titulo" className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
                Requisitos para alquilar
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {garantias.length > 0 && (
                  <div className="flex gap-2.5 sm:col-span-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="font-bold text-slate-900">Garantías aceptadas</dt>
                      <dd className="mt-1 flex flex-wrap gap-1.5">
                        {garantias.map((g) => (
                          <span key={g} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                            {GARANTIAS_LABELS[g as Garantia] ?? g}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </div>
                )}
                {property.deposito_meses != null && (
                  <div className="flex gap-2.5">
                    <Wallet className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="font-bold text-slate-900">Depósito</dt>
                      <dd className="text-slate-600">
                        {property.deposito_meses === 0
                          ? 'Sin depósito'
                          : `${property.deposito_meses} ${property.deposito_meses === 1 ? 'mes' : 'meses'} de alquiler`}
                      </dd>
                    </div>
                  </div>
                )}
                {property.duracion_contrato_meses != null && (
                  <div className="flex gap-2.5">
                    <FileText className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="font-bold text-slate-900">Contrato</dt>
                      <dd className="text-slate-600">
                        {property.duracion_contrato_meses < 12
                          ? `${property.duracion_contrato_meses} meses`
                          : `${property.duracion_contrato_meses / 12} ${property.duracion_contrato_meses === 12 ? 'año' : 'años'}`}
                      </dd>
                    </div>
                  </div>
                )}
                {property.amoblado && (
                  <div className="flex gap-2.5">
                    <Sofa className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <div>
                      <dt className="font-bold text-slate-900">Amoblado</dt>
                      <dd className="text-slate-600">Con muebles y equipamiento</dd>
                    </div>
                  </div>
                )}
              </dl>
            </section>
          )}

          {/* Ubicación en el mapa */}
          {hasCoords && (
            <section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-3" aria-labelledby="ubicacion-titulo">
              <h2 id="ubicacion-titulo" className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Ubicación
              </h2>
              <p className="text-sm text-slate-700">
                {[property.direccion_calle, ubicacionTexto].filter(Boolean).join(' • ')}
              </p>
              <PropertyLocationMap
                lat={Number(property.latitud)}
                lng={Number(property.longitud)}
                exacta={property.mostrar_direccion_exacta}
              />
              {!property.mostrar_direccion_exacta && (
                <p className="text-xs text-slate-500">
                  Zona aproximada. El anunciante te pasa la dirección exacta cuando coordinás la visita.
                </p>
              )}
            </section>
          )}

          {/* Descripción Completa */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Descripción del Inmueble
            </h3>
            <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
              {property.descripcion}
            </p>
          </div>
        </div>

        {/* Columna Derecha: Tarjeta de Contacto Anunciante */}
        <div className="lg:col-span-1 sticky top-24">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 space-y-6">
            <div className="pb-4 border-b border-slate-100">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Anunciante
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-1.5">
                {property.profiles?.nombre_inmobiliaria || property.profiles?.nombre_completo}
                {property.profiles?.verificado && (
                  <BadgeCheck className="w-5 h-5 text-emerald-600" aria-label="Anunciante verificado" />
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isDuenoDirecto ? 'Propietario / Dueño Directo' : property.profiles?.matricula_inmobiliaria ? `Inmobiliaria • Matrícula: ${property.profiles.matricula_inmobiliaria}` : 'Inmobiliaria'}
              </p>
            </div>

            {/* CTA WhatsApp Principal */}
            {whatsappNumber ? (
              <div className="space-y-3">
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md hover:shadow-lg transition cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5 fill-white text-emerald-600" />
                  <span>Contactar por WhatsApp</span>
                </a>
                <p className="text-[11px] text-center text-slate-400">
                  Respuesta directa sin intermediarios.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Contacto disponible vía mensaje interno.</p>
            )}

            {/* Información adicional de seguridad */}
            <div className="bg-slate-50 rounded-2xl p-4 text-xs text-slate-600 space-y-2 border border-slate-100">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>
                  Publicado {timeAgo(property.created_at)} (
                  {new Date(property.created_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })})
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                AlquilaNEA te conecta directamente con el propietario. No envíes dinero previo sin antes visitar el inmueble.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Barra fija de contacto en el celular (en desktop está la tarjeta lateral) */}
      {whatsappNumber && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-base font-extrabold text-slate-900 truncate">
              {formatCurrency(property.precio_mensual, property.moneda)}
              <span className="text-xs font-normal text-slate-500"> / mes</span>
            </div>
            <div className="text-xs text-slate-500 truncate">{ubicacionTexto}</div>
          </div>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md"
          >
            <MessageCircle className="w-5 h-5 fill-white text-emerald-600" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}


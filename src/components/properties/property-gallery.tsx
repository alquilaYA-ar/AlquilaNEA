'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { PropiedadFoto } from '@/types/database';

interface PropertyGalleryProps {
  fotos: PropiedadFoto[];
  titulo: string;
}

const FALLBACK_IMAGE = '/placeholder-property.svg';

export function PropertyGallery({ fotos, titulo }: PropertyGalleryProps) {
  const portadaIndex = fotos.findIndex((f) => f.es_portada);
  const [activeIndex, setActiveIndex] = useState(portadaIndex >= 0 ? portadaIndex : 0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const openButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const total = fotos.length;
  const currentImage = fotos[activeIndex]?.storage_path || FALLBACK_IMAGE;

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev === 0 ? total - 1 : prev - 1));
  }, [total]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev === total - 1 ? 0 : prev + 1));
  }, [total]);

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
    // Devolver el foco al botón que abrió el modal
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }, []);

  // Lightbox: teclado, trampa de foco y bloqueo de scroll del body
  useEffect(() => {
    if (!isLightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isLightboxOpen, handlePrev, handleNext, closeLightbox]);

  if (total === 0) {
    return (
      <div className="relative aspect-[16/9] md:aspect-[21/9] w-full rounded-3xl overflow-hidden shadow-md bg-slate-100">
        <Image src={FALLBACK_IMAGE} alt={titulo} fill priority sizes="100vw" className="object-cover" />
      </div>
    );
  }

  const arrowBase =
    'absolute top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-all shadow-lg cursor-pointer';

  return (
    <div className="space-y-4">
      {/* IMAGEN PRINCIPAL */}
      <div className="relative aspect-[16/9] md:aspect-[21/9] w-full rounded-3xl overflow-hidden shadow-md bg-slate-900 group">
        <Image
          src={currentImage}
          alt={`${titulo}: foto ${activeIndex + 1} de ${total}`}
          fill
          priority
          sizes="(max-width: 1280px) 100vw, 1280px"
          className="object-cover"
        />

        <div
          className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full shadow"
          aria-live="polite"
        >
          {activeIndex + 1} / {total}
        </div>

        <button
          ref={openButtonRef}
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-haspopup="dialog"
          className="absolute bottom-4 right-4 bg-white/90 hover:bg-white text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl shadow-lg backdrop-blur-sm transition flex items-center gap-2 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
          <span>Pantalla completa</span>
        </button>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto anterior"
              className={`${arrowBase} left-4 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 opacity-80 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100`}
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Foto siguiente"
              className={`${arrowBase} right-4 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 opacity-80 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100`}
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* MINIATURAS */}
      {total > 1 && (
        <div className="flex gap-3 overflow-x-auto p-1 pb-2" role="group" aria-label="Miniaturas de fotos">
          {fotos.map((foto, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={foto.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Ver foto ${idx + 1} de ${total}`}
                aria-current={isActive ? 'true' : undefined}
                className={`relative aspect-[4/3] w-24 sm:w-28 shrink-0 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                  isActive
                    ? 'border-orange-500 ring-2 ring-orange-200 shadow-md'
                    : 'border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-300'
                }`}
              >
                <Image src={foto.storage_path} alt="" fill sizes="112px" className="object-cover" />
              </button>
            );
          })}
        </div>
      )}

      {/* LIGHTBOX */}
      {isLightboxOpen && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Fotos de ${titulo}`}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-white pb-3 border-b border-white/10">
            <p className="text-sm font-semibold text-white/90 max-w-xl truncate">
              {titulo} • <span className="text-white/70">Foto {activeIndex + 1} de {total}</span>
            </p>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeLightbox}
              aria-label="Cerrar (Esc)"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex-1 my-4">
            <Image
              src={currentImage}
              alt={`${titulo}: foto ${activeIndex + 1} de ${total}`}
              fill
              sizes="95vw"
              className="object-contain"
            />
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Foto anterior"
                  className={`${arrowBase} left-2 sm:left-6 w-12 h-12 bg-white/20 hover:bg-white/40 text-white`}
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Foto siguiente"
                  className={`${arrowBase} right-2 sm:right-6 w-12 h-12 bg-white/20 hover:bg-white/40 text-white`}
                >
                  <ChevronRight className="w-6 h-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {total > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto py-2">
              {fotos.map((foto, idx) => (
                <button
                  key={foto.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ver foto ${idx + 1} de ${total}`}
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  className={`relative aspect-[4/3] w-14 sm:w-16 rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                    idx === activeIndex ? 'border-orange-500 ring-2 ring-orange-300' : 'border-white/20 opacity-50 hover:opacity-100'
                  }`}
                >
                  <Image src={foto.storage_path} alt="" fill sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

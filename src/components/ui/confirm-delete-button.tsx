'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Loader2, Trash2 } from 'lucide-react';

interface ConfirmDeleteButtonProps {
  /** Nombre de lo que se borra, para el texto accesible (ej. el título del aviso). */
  itemLabel: string;
}

/**
 * Botón de borrado en dos pasos para usar dentro de un <form action={...}>.
 * El primer click pide confirmación inline; el segundo envía el form y muestra el estado pendiente.
 */
export function ConfirmDeleteButton({ itemLabel }: ConfirmDeleteButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const { pending } = useFormStatus();

  if (pending) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-semibold text-red-600" role="status">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        Eliminando…
      </span>
    );
  }

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1" role="group" aria-label={`Confirmar eliminación de ${itemLabel}`}>
        <span className="text-xs font-semibold text-slate-700 px-1">¿Eliminar?</span>
        <button
          type="submit"
          autoFocus
          className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition cursor-pointer"
        >
          Sí, eliminar
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
        >
          Cancelar
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Eliminar publicación: ${itemLabel}`}
      className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
    >
      <Trash2 className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}

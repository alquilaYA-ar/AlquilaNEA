export const MOTIVOS_DENUNCIA = ['estafa', 'ya_alquilada', 'datos_falsos', 'fotos_falsas', 'precio_enganoso', 'otro'] as const;
export type MotivoDenuncia = (typeof MOTIVOS_DENUNCIA)[number];

export const MOTIVOS_DENUNCIA_LABELS: Record<MotivoDenuncia, string> = {
  estafa: 'Posible estafa (piden dinero antes de visitar, etc.)',
  ya_alquilada: 'Ya está alquilada',
  datos_falsos: 'Datos falsos o engañosos',
  fotos_falsas: 'Las fotos no corresponden',
  precio_enganoso: 'El precio no es el real',
  otro: 'Otro motivo',
};

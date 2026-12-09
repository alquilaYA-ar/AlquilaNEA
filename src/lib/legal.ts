// Datos del responsable del sitio, usados en Términos y Privacidad.
// COMPLETAR antes de lanzar: la Ley 25.326 y la de Defensa del Consumidor piden identificar
// a quien opera el sitio. Los campos vacíos no se muestran.

export const LEGAL = {
  /** Nombre y apellido, o razón social si hay una empresa. */
  responsable: '',
  /** Formato 20-12345678-9. */
  cuit: '',
  /** Domicilio legal (calle, número, ciudad, provincia). */
  domicilio: '',
  /** Correo para consultas legales y pedidos sobre datos personales. */
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '',
  /** Ciudad cuyos tribunales intervienen si hay un conflicto. */
  jurisdiccion: 'Corrientes',
  /** Fecha de la última versión de Términos y Privacidad. */
  ultimaActualizacion: 'diciembre de 2026',
} as const;

/** Edad mínima para registrarse y publicar. */
export const EDAD_MINIMA = 18;

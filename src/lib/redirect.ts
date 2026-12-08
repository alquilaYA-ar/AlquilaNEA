// Whitelist de rutas internas permitidas como destino después de login / callback de auth.
// Evita open-redirect: solo se aceptan estas rutas (y sus subrutas), nunca URLs armadas
// por un atacante como `//evil.com` o `/\evil.com` (el navegador convierte `\` en `/`).
const ALLOWED_REDIRECT_PATHS = [
  '/',
  '/admin',
  '/mis-publicaciones',
  '/mi-cuenta',
  '/publicar',
  '/nueva-clave',
  '/propiedades',
  '/propiedad',
  '/contacto',
];

const SAFE_PATH_RE = /^\/[A-Za-z0-9\-_/]*$/;

/** true si `path` es una ruta interna de la whitelist. Rechaza query, `\`, `//`, esquemas, etc. */
export function isAllowedRedirect(path: string | null | undefined): path is string {
  if (!path || !SAFE_PATH_RE.test(path) || path.startsWith('//')) return false;
  return ALLOWED_REDIRECT_PATHS.some(
    (allowed) => path === allowed || (allowed !== '/' && path.startsWith(`${allowed}/`))
  );
}

/** Igual que isAllowedRedirect pero además excluye /admin (para destinos de usuarios no-admin). */
export function isAllowedUserRedirect(path: string | null | undefined): path is string {
  return isAllowedRedirect(path) && path !== '/admin' && !path.startsWith('/admin/');
}

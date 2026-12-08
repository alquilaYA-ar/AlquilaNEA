import 'server-only';
import { headers } from 'next/headers';
import { getServiceClient } from '@/lib/supabase/service';

export const TOO_MANY_REQUESTS = 'Demasiados intentos. Esperá unos minutos y volvé a intentar.';

/**
 * IP del cliente. En Vercel `x-real-ip` lo fija la plataforma y no se puede falsificar;
 * el primer valor de `x-forwarded-for` sí lo puede mandar el cliente, por eso va último.
 */
export async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const ip = h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',').pop()?.trim();
    return (ip || 'unknown').slice(0, 64);
  } catch {
    return 'unknown';
  }
}

/**
 * Devuelve true si la acción está permitida.
 * La función SQL solo es ejecutable con la service role key, así que nadie puede
 * llamarla desde la API pública para bloquear a otro usuario.
 *
 * failClosed=false (default): si el rate limiter no está disponible, deja pasar.
 * failClosed=true: si no está disponible, bloquea (usar en el panel de administración).
 */
export async function rateLimit(
  key: string,
  max: number,
  windowSeconds: number,
  { failClosed = false }: { failClosed?: boolean } = {}
): Promise<boolean> {
  const supabase = getServiceClient();
  if (!supabase) {
    console.error('rateLimit: falta SUPABASE_SERVICE_ROLE_KEY');
    return !failClosed;
  }

  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error('rateLimit error:', error.message);
      return !failClosed;
    }
    return data !== false;
  } catch (err) {
    console.error('rateLimit exception:', err);
    return !failClosed;
  }
}

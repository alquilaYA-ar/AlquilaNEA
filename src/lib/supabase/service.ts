import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null = null;

/**
 * Cliente con la service role key: IGNORA RLS. Solo para operaciones internas del
 * servidor que no deben estar expuestas a la API pública (hoy: rate limiting).
 * Nunca usarlo para leer o escribir datos en nombre de un usuario.
 * Devuelve null si la key no está configurada.
 */
export function getServiceClient(): SupabaseClient | null {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  cached = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return cached;
}

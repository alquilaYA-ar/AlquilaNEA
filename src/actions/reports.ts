'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getClientIp, rateLimit, TOO_MANY_REQUESTS } from '@/lib/rate-limit';
import { firstZodError } from '@/lib/validations/auth';
import { MOTIVOS_DENUNCIA } from '@/lib/validations/report';

const reportSchema = z.object({
  propertyId: z.string().uuid('Aviso inválido'),
  motivo: z.enum(MOTIVOS_DENUNCIA, { message: 'Elegí un motivo' }),
  detalle: z.string().trim().max(1000, 'Máximo 1000 caracteres').optional(),
  // Honeypot anti-bots: debe venir vacío
  website: z.string().max(0).optional(),
});

export type ReportInput = z.input<typeof reportSchema>;

/** Denuncia pública de un aviso. Lo revisa un administrador desde el panel. */
export async function reportProperty(input: ReportInput): Promise<{ success: boolean; error?: string }> {
  try {
    const parsed = reportSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: firstZodError(parsed.error) };
    if (parsed.data.website) return { success: true }; // bot: fingimos éxito

    const ip = await getClientIp();
    const { propertyId, motivo, detalle } = parsed.data;
    if (
      !(await rateLimit(`report:ip:${ip}`, 5, 3600)) ||
      !(await rateLimit(`report:prop:${propertyId}:${ip}`, 1, 86400))
    ) {
      return { success: false, error: TOO_MANY_REQUESTS };
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('denuncias').insert({
      propiedad_id: propertyId,
      motivo,
      detalle: detalle || null,
      user_id: user?.id ?? null,
    });

    if (error) {
      console.error('reportProperty db error:', error);
      return { success: false, error: 'No pudimos enviar la denuncia. Intentá de nuevo más tarde.' };
    }
    return { success: true };
  } catch (err) {
    console.error('reportProperty error:', err);
    return { success: false, error: 'No pudimos enviar la denuncia. Intentá de nuevo más tarde.' };
  }
}

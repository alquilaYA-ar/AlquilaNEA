'use server';

import { createClient } from '@/lib/supabase/server';
import { Profile } from '@/types/database';
import { revalidatePath } from 'next/cache';
import { getSiteUrl } from '@/lib/utils';
import { getClientIp, rateLimit, TOO_MANY_REQUESTS } from '@/lib/rate-limit';
import { removeStorageFilesByUrls, removeUserStorageFolder } from '@/lib/storage-cleanup';
import {
  signUpSchema,
  signInSchema,
  emailSchema,
  passwordSchema,
  updateProfileSchema,
  UpdateProfileInput,
  firstZodError,
} from '@/lib/validations/auth';

export interface SignUpInput {
  email: string;
  password: string;
  nombreCompleto: string;
  whatsapp: string;
  tipoAnunciante: 'dueno_directo' | 'inmobiliaria';
  nombreInmobiliaria?: string;
  matriculaInmobiliaria?: string;
  telefono?: string;
  aceptaTerminos: boolean;
}

export async function signUp(rawInput: SignUpInput) {
  try {
    const parsed = signUpSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: firstZodError(parsed.error) };
    }
    const input = parsed.data;

    const supabase = await createClient();
    const siteUrl = getSiteUrl();

    const ip = await getClientIp();
    if (!(await rateLimit(`signup:ip:${ip}`, 5, 3600))) {
      return { success: false, error: TOO_MANY_REQUESTS };
    }

    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${siteUrl}/auth/callback?next=/mis-publicaciones`,
        data: {
          nombre_completo: input.nombreCompleto,
          whatsapp: input.whatsapp,
          tipo_anunciante: input.tipoAnunciante,
          nombre_inmobiliaria: input.nombreInmobiliaria || null,
          matricula_inmobiliaria: input.matriculaInmobiliaria || null,
          telefono: input.telefono || null,
          // Constancia de aceptación (mayoría de edad + Términos + Privacidad)
          acepto_terminos_at: new Date().toISOString(),
        },
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Si Supabase tiene verificación de correo activada, session será null hasta que confirme
    const requiresVerification = !data.session;

    // El perfil lo crea el trigger handle_new_user de la base de datos (con rol validado).

    revalidatePath('/', 'layout');
    return {
      success: true,
      user: data.user,
      session: data.session,
      requiresVerification,
      email: input.email,
    };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error inesperado al registrar usuario.' };
  }
}

export async function signIn(rawEmail: string, rawPassword: string) {
  try {
    const parsedIn = signInSchema.safeParse({ email: rawEmail, password: rawPassword });
    if (!parsedIn.success) {
      return { success: false, error: firstZodError(parsedIn.error), isAdmin: false };
    }
    const { email, password } = parsedIn.data;

    const supabase = await createClient();

    // Anti fuerza bruta: por IP (20 / 15 min) y por correo (6 / 15 min)
    const ip = await getClientIp();
    const okIp = await rateLimit(`login:ip:${ip}`, 20, 900);
    const okEmail = await rateLimit(`login:email:${email}`, 6, 900);
    if (!okIp || !okEmail) {
      return { success: false, error: TOO_MANY_REQUESTS, isAdmin: false };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: error.message, isAdmin: false };
    }

    const { data: profile } = await supabase.rpc('get_my_profile').maybeSingle<Profile>();

    if (profile?.suspendido) {
      await supabase.auth.signOut();
      return { success: false, error: 'Tu cuenta está suspendida. Contactá a soporte.', isAdmin: false };
    }
    const { data: isAdminRpc } = await supabase.rpc('is_admin');
    const isAdmin = isAdminRpc === true;

    revalidatePath('/', 'layout');
    return { success: true, user: data.user, isAdmin };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al iniciar sesión.' };
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
}

export async function getCurrentUser(): Promise<{ user: any; profile: Profile | null }> {
  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return { user: null, profile: null };
    }

    const { data: profile, error: profileError } = await supabase
      .rpc('get_my_profile')
      .maybeSingle<Profile>();

    if (profileError || !profile) {
      // Perfil de respaldo desde la metadata si aún no se sincronizó
      const fallbackProfile: Profile = {
        id: user.id,
        nombre_completo: user.user_metadata?.nombre_completo || 'Usuario',
        whatsapp: user.user_metadata?.whatsapp || '',
        email_contacto: user.email || '',
        // Nunca tomar roles de user_metadata: el usuario puede editarla a gusto.
        tipo_anunciante: user.user_metadata?.tipo_anunciante === 'inmobiliaria' ? 'inmobiliaria' : 'dueno_directo',
        nombre_inmobiliaria: user.user_metadata?.nombre_inmobiliaria || null,
        matricula_inmobiliaria: user.user_metadata?.matricula_inmobiliaria || null,
        telefono: user.user_metadata?.telefono || null,
        created_at: user.created_at,
        updated_at: user.updated_at || user.created_at,
      };
      return { user, profile: fallbackProfile };
    }

    return { user, profile: profile as Profile };
  } catch (err) {
    console.error('getCurrentUser error:', err);
    return { user: null, profile: null };
  }
}


export async function requestPasswordReset(rawEmail: string) {
  try {
    const parsed = emailSchema.safeParse(rawEmail);
    if (!parsed.success) {
      return { success: false, error: firstZodError(parsed.error) };
    }
    const supabase = await createClient();
    const siteUrl = getSiteUrl();
    const ip = await getClientIp();
    if (!(await rateLimit(`reset:ip:${ip}`, 5, 3600)) || !(await rateLimit(`reset:email:${parsed.data}`, 3, 3600))) {
      return { success: false, error: TOO_MANY_REQUESTS };
    }
    // Respuesta siempre genérica: no revelamos si el correo existe o no (anti-enumeración)
    await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${siteUrl}/auth/callback?next=/nueva-clave`,
    });
    return { success: true };
  } catch (err) {
    console.error('requestPasswordReset error:', err);
    return { success: true };
  }
}

export async function updatePassword(rawPassword: string) {
  try {
    const parsed = passwordSchema.safeParse(rawPassword);
    if (!parsed.success) {
      return { success: false, error: firstZodError(parsed.error) };
    }
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: 'El enlace expiró. Solicitá uno nuevo.' };
    }
    const ip = await getClientIp();
    if (!(await rateLimit(`password:update:${user.id}:${ip}`, 5, 3600))) {
      return { success: false, error: TOO_MANY_REQUESTS };
    }
    const { error } = await supabase.auth.updateUser({ password: parsed.data });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'No se pudo actualizar la contraseña.' };
  }
}

export async function updateMyProfile(rawInput: UpdateProfileInput) {
  try {
    const parsed = updateProfileSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: firstZodError(parsed.error) };
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: 'Tu sesión expiró. Volvé a iniciar sesión.' };
    }

    const ip = await getClientIp();
    if (!(await rateLimit(`profile:update:${user.id}:${ip}`, 10, 60))) {
      return { success: false, error: TOO_MANY_REQUESTS };
    }

    const { data: current } = await supabase
      .from('profiles')
      .select('tipo_anunciante')
      .eq('id', user.id)
      .single();

    const isInmo = current?.tipo_anunciante === 'inmobiliaria';
    const v = parsed.data;

    if (isInmo && !v.nombreInmobiliaria?.trim()) {
      return { success: false, error: 'El nombre de la inmobiliaria es obligatorio.' };
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        nombre_completo: v.nombreCompleto,
        whatsapp: v.whatsapp,
        telefono: v.telefono || null,
        nombre_inmobiliaria: isInmo ? v.nombreInmobiliaria || null : null,
        matricula_inmobiliaria: isInmo ? v.matriculaInmobiliaria || null : null,
      })
      .eq('id', user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/mi-cuenta');
    revalidatePath('/mis-publicaciones');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'No se pudieron guardar los cambios.' };
  }
}

/**
 * El usuario borra su propia cuenta, sus avisos y sus fotos (derecho de supresión, Ley 25.326).
 * Pide la contraseña de nuevo para que una sesión robada o una pestaña abierta no alcancen.
 */
export async function deleteMyAccount(rawPassword: string) {
  try {
    const password = typeof rawPassword === 'string' ? rawPassword : '';
    if (!password || password.length > 72) {
      return { success: false, error: 'Ingresá tu contraseña para confirmar.' };
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) {
      return { success: false, error: 'Tu sesión expiró. Volvé a iniciar sesión.' };
    }

    const ip = await getClientIp();
    if (!(await rateLimit(`account:delete:${user.id}:${ip}`, 5, 3600))) {
      return { success: false, error: TOO_MANY_REQUESTS };
    }

    const { error: authError } = await supabase.auth.signInWithPassword({ email: user.email, password });
    if (authError) {
      return { success: false, error: 'La contraseña no es correcta.' };
    }

    const { data: profile } = await supabase.rpc('get_my_profile').maybeSingle<Profile>();
    if (profile?.es_admin) {
      return { success: false, error: 'Las cuentas de administrador no se pueden borrar desde acá.' };
    }

    // Fotos del Storage primero: las filas se borran en cascada con la cuenta
    const { data: fotos } = await supabase
      .from('propiedad_fotos')
      .select('storage_path, propiedades!inner(anunciante_id)')
      .eq('propiedades.anunciante_id', user.id);
    await removeStorageFilesByUrls(supabase, (fotos || []).map((f: { storage_path: string | null }) => f.storage_path));
    await removeUserStorageFolder(supabase, user.id);

    const { error: rpcError } = await supabase.rpc('delete_my_account');
    if (rpcError) {
      console.error('deleteMyAccount rpc error:', rpcError);
      return { success: false, error: 'No pudimos borrar la cuenta. Escribinos desde Contacto y lo hacemos nosotros.' };
    }

    await supabase.auth.signOut();
    revalidatePath('/', 'layout');
    revalidatePath('/propiedades');
    return { success: true };
  } catch (err) {
    console.error('deleteMyAccount error:', err);
    return { success: false, error: 'No pudimos borrar la cuenta. Probá de nuevo en unos minutos.' };
  }
}

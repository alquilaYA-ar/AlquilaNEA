# Seguridad: qué depende de la configuración externa

El código asume que en Supabase y Vercel hay cosas configuradas que **no están en el repo**. Si algo de esto falla, empezá por acá.

## Checklist de configuración

| # | Qué | Dónde | Estado |
|---|-----|-------|--------|
| 1 | `supabase/security_fixes_1_additive.sql` | Supabase → SQL Editor | ✅ Verificado el 08/12/2026 (existen `get_my_profile` y `admin_list_profiles`) |
| 2 | Variable `SUPABASE_SERVICE_ROLE_KEY` (Production + Preview) | Vercel → Settings → Environment Variables (y redeploy) | ❓ Sin verificar |
| 3 | `supabase/security_fixes_2_restrict.sql` (correr **después** del 2) | Supabase → SQL Editor | ❓ Sin verificar |
| 4 | `supabase/ubicacion_mapa.sql` (columnas `latitud`/`longitud`), **antes** de desplegar el mapa | Supabase → SQL Editor | ✅ Aplicado |
| 5 | `supabase/requisitos_y_confianza.sql` (requisitos, `verificado`, tabla `denuncias`), **antes** de desplegar | Supabase → SQL Editor | ✅ Aplicado |
| 6 | `supabase/borrar_mi_cuenta.sql` (función `delete_my_account`), **antes** de desplegar | Supabase → SQL Editor | ❓ Pendiente |
| 7 | Activar **Analytics** en el proyecto | Vercel → Analytics → Enable | ❓ Pendiente |
| 8 | Completar responsable, CUIT y domicilio en `src/lib/legal.ts` | Código | ❓ Pendiente |

> Si al publicar o editar aparece un error con `latitud` o `longitud` ("column does not exist"), falta el paso 4.
> Si el listado aparece **vacío** y los logs dicen `column profiles_1.verificado does not exist`, falta el paso 5.
> Si /admin/denuncias dice que no se pudieron cargar, falta el paso 5.
> Si "Eliminar mi cuenta" responde "No pudimos borrar la cuenta. Escribinos desde Contacto", falta el paso 6. Ojo: en ese caso las fotos del usuario ya se borraron del Storage, así que corré el paso 6 antes de desplegar.

> Los archivos `supabase/*.sql` están en `.gitignore`: guardalos fuera del repo también (Drive, etc.).
> **Nunca ejecutar `supabase/fix_handle_new_user.sql`**: es una versión vieja e insegura (permitía registrarse como admin).

## Síntomas → causa probable

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| El panel admin dice "Demasiados intentos" en cualquier acción (suspender, borrar, etc.) | Falta `SUPABASE_SERVICE_ROLE_KEY` en Vercel: el rate limit del admin es *fail-closed* | Agregar la variable y hacer redeploy. En los logs de Vercel aparece `rateLimit: falta SUPABASE_SERVICE_ROLE_KEY` |
| El login nunca bloquea por intentos fallidos | Misma causa (para usuarios comunes el rate limit es *fail-open*) | Igual que arriba |
| Logs con `rateLimit error: permission denied for function check_rate_limit` | Se corrió el SQL parte 2 pero la app usa una key que no es service role | Revisar que la variable tenga la key **secret/service_role**, no la publishable |
| Mi cuenta muestra datos incompletos, un admin entra como usuario común o un suspendido puede loguearse | No existe `get_my_profile` (SQL parte 1 no aplicado o se revirtió) | Correr `security_fixes_1_additive.sql` |
| El panel admin no lista usuarios / estadísticas en 0 | No existe `admin_list_profiles`, o el usuario no es admin según `is_admin()` | Correr parte 1; revisar `es_admin` del perfil |
| Error `permission denied for table profiles` en alguna pantalla | Con el SQL parte 2 aplicado, algún código hace `select('*')` o pide email/teléfono/flags de `profiles` | Usar `PUBLIC_PROFILE_COLUMNS` (datos de otros), `rpc('get_my_profile')` (propio) o `rpc('admin_list_profiles')` (admin) |
| Un anunciante no puede destacar su aviso ni cambiar `visitas_count` | Es intencional: el trigger `protect_property_privileged_columns` solo lo permite a admins y a funciones internas | Hacerlo desde el panel admin o una función `SECURITY DEFINER` |
| Links de confirmación o recuperación terminan en "El enlace es inválido o expiró" | El link venció, ya se usó o se abrió en otro dispositivo (PKCE) | Pedir uno nuevo. Mejora pendiente: usar `{{ .TokenHash }}` en las plantillas de email |
| Redirección después del login va siempre a `/mis-publicaciones` | El `redirectTo` no está en la whitelist de `src/lib/redirect.ts` | Agregar la ruta a `ALLOWED_REDIRECT_PATHS` |

## Cómo verificar rápido

En Supabase → SQL Editor:

```sql
-- Parte 1 aplicada: deben aparecer las 3 funciones
select proname from pg_proc
where proname in ('get_my_profile', 'admin_list_profiles', 'protect_property_privileged_columns');

-- handle_new_user es la versión segura: debe contener 'inmobiliaria' y NO un cast directo al enum
select prosrc from pg_proc where proname = 'handle_new_user';

-- Parte 2 aplicada: 'authenticated' NO debe tener SELECT sobre email_contacto
select has_column_privilege('authenticated', 'public.profiles', 'email_contacto', 'SELECT');  -- esperado: false
select has_function_privilege('anon', 'public.check_rate_limit(text,int,int)', 'EXECUTE');      -- esperado: false

-- Admins reales (revisar que no haya desconocidos)
select id, nombre_completo, email_contacto, es_admin, tipo_anunciante
from public.profiles where es_admin or tipo_anunciante::text = 'admin';
```

## Pendientes de seguridad (no críticos)

- `updatePassword` no pide la contraseña actual (activar "Secure password change" en Supabase Auth).
- Al suspender un usuario no se cierran sus sesiones activas.
- Al reactivar un usuario se reactivan **todas** sus publicaciones, incluso las que estaban alquiladas o pausadas.
- `propiedad_fotos` no limita cantidad ni formato de URL a nivel base de datos.
- `increment_visitas` se puede llamar sin límite (visitas infladas).
- CSP usa `'unsafe-inline'` en `script-src`.

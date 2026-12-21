# Registro real en el Preview de ALTORA

Estado al 17/12/2026. Separa lo verificado de lo que depende de los paneles de Cloudflare y Supabase.

## 1. Por qué el Preview mostraba "Modo muestra"

El cliente de Supabase solo se crea si el **build** tiene `NEXT_PUBLIC_SUPABASE_URL` y una clave pública. Al ser una exportación estática, Next.js incrusta esos valores durante el build: no se pueden cambiar después en tiempo de ejecución.

Sobre el mismo commit existen **dos builds** del mismo Preview (evidencia en la API pública de GitHub, commit `207ade7`):

| Origen | Evidencia | Variables de Supabase |
|---|---|---|
| Workflow de GitHub Actions (`wrangler pages deploy`) | Paso "Deploy to Cloudflare Pages" = success. Solo corre si los secrets de Supabase existen | Sí (secrets de GitHub) |
| Integración Git de Cloudflare Pages (build propio) | Check "Cloudflare Pages" (app `cloudflare-workers-and-pages`) = success | **Solo si están cargadas como variables de build en Cloudflare** |

Ambos publican en el alias `feature-altora-frontend.viventa-salta.pages.dev`; gana el que termine último. Si el build de Cloudflare no tiene las variables, el sitio queda en modo muestra aunque el de GitHub sí las tuviera.

**Qué no pude verificar:** qué despliegue sirve hoy el alias (el host está bloqueado desde mi entorno y no tengo sesión de Cloudflare). Cómo comprobarlo: Cloudflare → Workers & Pages → `viventa-salta` → Deployments → último Preview de `feature/altora-frontend`; la columna de origen indica Git o carga directa. En la web, la píldora superior muestra "● Conectado" cuando el bundle tiene la configuración.

## 2. Configuración necesaria (la hace el propietario en los paneles)

**Cloudflare Pages → `viventa-salta` → Settings → variables de *build* del entorno Preview** (no las variables de Functions/runtime: no sirven para esto):

- `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (recomendada) o `NEXT_PUBLIC_SUPABASE_ANON_KEY` (sigue funcionando): clave pública *publishable*/anon.
- No definir `NEXT_PUBLIC_DEMO_RETENTION_DAYS`: el cron de purga fue desactivado, y esa variable haría que la web avise que las cuentas se borran automáticamente.
- `RESEND_API_KEY` es de runtime (Functions) y va aparte, como secret.

Alternativa para evitar la doble publicación: desactivar los despliegues automáticos de la integración Git de Cloudflare y dejar el workflow de GitHub como única fuente.

Nunca poner `service_role` ni `sb_secret_...` en variables `NEXT_PUBLIC_*`. El cliente ahora lo detecta y se bloquea con un mensaje (sin mostrar la clave).

**Supabase → Authentication → URL Configuration:**
- Site URL: el sitio de producción cuando exista (hoy, lo que corresponda).
- Redirect URLs: agregar `https://feature-altora-frontend.viventa-salta.pages.dev/**` (y el dominio de producción). El código envía `emailRedirectTo` con el origen actual; si no está permitido, Supabase usa el Site URL y el enlace del correo llevaría a otro sitio.

## 3. Correos de confirmación: bloqueo práctico

Según la documentación de Supabase (https://supabase.com/docs/guides/auth/auth-smtp), sin SMTP propio el servicio integrado **solo entrega a miembros del equipo del proyecto** (otras direcciones fallan con "Email address not authorized") y está limitado a **2 mensajes por hora**. Con SMTP propio, el límite del panel pasa a 30 por hora.

Consecuencia: para probar registros con cuentas reales hace falta una de estas opciones, a decidir por el propietario:

1. Probar solo con correos de miembros del equipo de Supabase (rápido, limitado).
2. Configurar SMTP propio (por ejemplo Resend con un dominio verificado). El remitente `onboarding@resend.dev` solo envía al titular de la cuenta de Resend.
3. Desactivar "Confirm email". **Es el mismo proyecto Supabase que usaría producción**, así que cualquiera podría registrarse con correos ajenos o falsos. No lo recomiendo sin una justificación explícita y por tiempo limitado.

## 4. Cambios de código (`lib/supabase-config.ts`, `lib/supabase.ts`, `lib/signup-outcome.ts`, `app/property-app.tsx`)

- Acepta `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y mantiene `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Valida la URL (https; http solo para localhost) y rechaza claves `service_role` / `sb_secret_`.
- Sin configuración: la ventana de cuenta muestra un error claro que nombra las variables faltantes, no crea ninguna cuenta ni guarda contraseñas. Los avisos de muestra se conservan.
- Alta: el correo de confirmación vuelve al sitio actual (`emailRedirectTo`). Si el correo ya está registrado, Supabase no devuelve error (devuelve `identities` vacío); ahora se informa "Ese correo ya tiene una cuenta" en lugar de decir que se envió un correo.
- Sin cambios visuales ni de diseño.

## 5. Qué quedó verificado y qué no

| Verificación | Dónde | Resultado |
|---|---|---|
| 17 pruebas (`npm test`): variables ausentes, configurado, publishable/anon, claves secretas, signUp con y sin sesión, errores de Auth, correo ya registrado | Local (Node 22) | Pasaron. Con el código desactivado, fallan 2 de ellas |
| Trigger de alta crea perfil y contacto con el rol elegido; rol ausente o inválido falla | Local, PostgreSQL 16 simulado | Pasó |
| `tsc --strict` de `lib/supabase-config.ts` y `lib/signup-outcome.ts`; análisis sintáctico de `property-app.tsx` | Local | OK |
| Lint, build completo y tipos de `lib/supabase.ts` y `property-app.tsx` | **Pendiente: GitHub Actions** (no hay `node_modules` ni red donde se preparó el cambio) | — |
| Que el Preview publicado tenga las variables | **Pendiente: panel de Cloudflare** | — |
| Registro real, correo de confirmación, creación de perfil y login en el Preview | **Pendiente: propietario** (requiere configuración de la sección 2 y SMTP de la sección 3) | — |

Para la prueba real, en el SQL Editor (solo lectura): `select id, full_name, role, created_at from public.profiles order by created_at desc limit 5;` y `select profile_id, phone, public_email from public.profile_contacts order by profile_id limit 5;` confirman que se crearon el perfil y el contacto con el rol elegido.

No se simuló ni se afirma ninguna creación de cuenta real.

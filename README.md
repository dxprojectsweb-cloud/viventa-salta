# Viventa

Plataforma inmobiliaria responsive para explorar y publicar propiedades en Salta, en venta o alquiler. Incluye fichas con planos 2D, enlaces opcionales a recorridos 3D, ubicación, contacto con el anunciante, cuentas por perfil y reseñas recíprocas entre clientes y propietarios.

## Desarrollo local

```bash
npm ci
```

Copiá `.env.example` como `.env.local` y completá las credenciales públicas del proyecto Supabase. Si todavía no hay un proyecto conectado, la web se inicia en modo de presentación con avisos y puntuaciones ilustrativos; el registro, el inicio de sesión, las publicaciones y las reseñas reales quedan desactivados.

```bash
npm run dev
```

Abrí http://localhost:3000.

## Configuración de Supabase

1. Creá un proyecto en [Supabase](https://supabase.com/).
2. En un proyecto nuevo, ejecutá `supabase/schema.sql` desde **SQL Editor**. Crea perfiles, propiedades, consultas, reseñas y consultas comerciales de licencias con políticas RLS. Si la base ya está creada, no repitas ese esquema: ejecutá las migraciones necesarias dentro de `supabase/migrations/`, incluida `20261207030000_license_leads.sql` para habilitar el formulario de `/licencias`.
3. En **Project Settings → API**, copiá la URL del proyecto y la clave pública `anon`/publishable en `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica-anon
   ```

4. Configurá el proveedor de correo y las URLs de redirección de autenticación en Supabase para el dominio local y el de producción.
5. El registro ofrece dos perfiles: **propietario o vendedor**, que puede publicar, y **cliente (comprador o inquilino)**, que puede consultar. Después de una consulta, ambas partes pueden dejar una reseña de 1 a 5 estrellas. Los datos de contacto son opcionales; solo se muestran públicamente cuando el propietario tiene un aviso publicado. El teléfono de un cliente no se expone a los anunciantes.

La aplicación nunca usa la clave `service_role` en el navegador. Las imágenes y los planos se ingresan como URLs HTTPS; los recorridos 3D se enlazan a un visor externo.

## Cuentas de demostración temporales (opcional)

Para una web pública de demo donde cualquiera pueda crear usuarios sin acumular datos de prueba:

1. En **SQL Editor** de Supabase, ejecutá `supabase/migrations/20261208110000_demo_account_expiry.sql`. Desde ese momento, cada cuenta nueva vence a los 7 días y se elimina sola, junto con sus avisos, consultas y reseñas. Una tarea de `pg_cron` revisa los vencimientos cada hora. Las cuentas que ya existían no vencen.
2. Para conservar una cuenta nueva (por ejemplo la tuya), ejecutá `update public.profiles set demo_expires_at = null where id = '<uuid del usuario>';`. Para cambiar la duración, ver los comentarios al inicio de la migración.
3. Para mostrar el aviso de demo en la web, definí la variable `NEXT_PUBLIC_DEMO_RETENTION_DAYS` con la misma cantidad de días (en `.env.local` para pruebas locales, y como **variable** —no secret— de GitHub Actions en **Settings → Secrets and variables → Actions → Variables** para el sitio publicado). Sin esa variable no se muestra ningún aviso.

No apliques esta migración en una base con usuarios reales que deban conservarse. Para apagar la limpieza automática: `select cron.unschedule('purge-expired-demo-accounts');`.

## Build y despliegue en Cloudflare Pages

Next.js genera una exportación estática en `out/`, compatible con Cloudflare Pages:

```bash
npm run lint
npm run build
```

El workflow `.github/workflows/deploy-cloudflare-pages.yml` valida y publica cada cambio en `main`. Para activarlo:

1. Creá el proyecto Pages `viventa-salta` en Cloudflare y obtené el ID de la cuenta.
2. Creá un API token de Cloudflare con permiso **Account → Cloudflare Pages → Edit**.
3. En **Settings → Secrets and variables → Actions** del repositorio GitHub, configurá los secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. El workflow también acepta los alias `CLT`, `CLAID`, `URL` y `K`, respectivamente.

Si faltan credenciales de Cloudflare o Supabase, el workflow igual ejecuta las verificaciones, pero omite el despliegue y lo informa en sus logs. La clave `anon` es pública por diseño y el acceso a los datos se controla con las políticas RLS del esquema.

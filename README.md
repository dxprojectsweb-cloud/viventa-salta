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

## Build y despliegue en Cloudflare Pages

Next.js genera una exportación estática en `out/`, compatible con Cloudflare Pages:

```bash
npm run lint
npm run build
```

El workflow `.github/workflows/deploy-cloudflare-pages.yml` valida y publica cada cambio en `main`. Para activarlo:

1. Creá el proyecto Pages `viventa-salta` en Cloudflare y obtené el ID de la cuenta.
2. Creá un API token de Cloudflare con permiso **Account → Cloudflare Pages → Edit**.
3. En **Settings → Secrets and variables → Actions** del repositorio GitHub, configurá los secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

Si faltan credenciales de Cloudflare o Supabase, el workflow igual ejecuta las verificaciones, pero omite el despliegue y lo informa en sus logs. La clave `anon` es pública por diseño y el acceso a los datos se controla con las políticas RLS del esquema.

# Endpoint de soporte ALTORA

## Producción / Preview (Cloudflare Pages)

El formulario del sitio envía `POST /api/support/contact`. La ruta está implementada como Pages Function en:

`functions/api/support/contact.ts`

No crear un Route Handler de Next.js para esta ruta: el proyecto usa `output: "export"` y Next.js genera el sitio estático.

### Secreto obligatorio

Configurar `RESEND_API_KEY` en Cloudflare Pages → Settings → Variables and Secrets, tanto en **Production** como en **Preview**. Debe ser un secreto (no una variable `NEXT_PUBLIC_*`). No guardar la clave en Git.

El remitente actual es `ALTORA <onboarding@resend.dev>`. Resend puede limitar destinatarios cuando se usa el dominio de prueba. Si no permite enviar a `dxprojectsweb@gmail.com`, verificar un dominio propio en Resend y cambiar el campo `from` en la función por una dirección de ese dominio.

### Prueba de envío

Con el sitio desplegado y el secreto configurado:

```bash
curl -i https://TU-DOMINIO/api/support/contact \
  -H 'Content-Type: application/json' \
  --data '{"name":"Prueba ALTORA","email":"TU-CORREO","topic":"consulta","message":"Prueba de recepción del formulario de soporte ALTORA."}'
```

Una respuesta HTTP 200 con `{"ok":true,"id":"..."}` indica que Resend aceptó el correo. Confirmar además que el mensaje llegó a `dxprojectsweb@gmail.com` (y revisar spam). Los errores de proveedor se devuelven como 502; falta de secreto, como 503; límite, como 429.

## Desarrollo local

`npm run dev` ejecuta solo Next.js. Por eso la función de Cloudflare no se ejecuta y `/api/support/contact` devuelve 404.

Para probar localmente el endpoint, instalar/usar Wrangler y ejecutar Pages Functions con el directorio de salida estática:

1. Generar el sitio: `npm run build`.
2. Configurar un archivo local `.dev.vars` con `RESEND_API_KEY=...` (no versionarlo).
3. Ejecutar Wrangler Pages en modo local apuntando al directorio exportado `out` y a la carpeta `functions`. La forma exacta del comando debe ajustarse a la versión de Wrangler instalada en el proyecto.

No usar credenciales reales en capturas, logs o archivos versionados.

## Protección contra abuso

La función incorpora honeypot y un límite best-effort de 3 solicitudes por IP cada 10 minutos en cada isolate. Esto no es un contador global distribuido. Antes de producción, agregar una regla de rate limiting en Cloudflare WAF para `POST /api/support/contact` (por IP, 3 solicitudes en 10 minutos como punto de partida) y revisar su comportamiento con tráfico real.

## Contrato JSON

Campos obligatorios:
- `name`: 2–100 caracteres.
- `email`: dirección válida, hasta 254 caracteres.
- `topic`: `consulta`, `tecnico`, `cuenta`, `publicacion`, `reclamo` u `otro`.
- `message`: 10–3000 caracteres.
- `website`: honeypot opcional; si contiene texto, la función responde de forma silenciosa sin enviar.

El endpoint no persiste consultas en Supabase. El mensaje se envía a `dxprojectsweb@gmail.com` mediante Resend.

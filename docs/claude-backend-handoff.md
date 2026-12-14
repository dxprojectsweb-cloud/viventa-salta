# ALTORA — handoff de backend para Claude

Rama de trabajo: `feature/altora-frontend`

Este documento describe el contrato backend que necesita el frontend actualizado. No se modificaron Supabase, tablas, políticas RLS ni secretos.

## 1. Formulario de soporte por email

### Estado del frontend
- Componente: `app/_components/support-contact.tsx`
- Sección integrada en la home, ancla `#soporte`.
- Email oficial visible: `dxprojectsweb@gmail.com`.
- Canal previsto: formulario web; también existe enlace `mailto:` como alternativa manual.
- WhatsApp no forma parte de esta entrega.
- El formulario hace `POST /api/support/contact` con JSON:

```json
{
  "name": "Nombre del usuario",
  "email": "usuario@correo.com",
  "topic": "consulta | tecnico | cuenta | publicacion | reclamo | otro",
  "message": "Detalle de la solicitud"
}
```

El campo honeypot `website` se comprueba en el cliente y no se envía en el JSON. El frontend solo muestra confirmación de recepción si el endpoint responde con un status 2xx. Si el endpoint no existe o falla, informa que el formulario aún no está habilitado y ofrece el email directo.

### Trabajo backend requerido
Implementar `POST /api/support/contact` como Route Handler de Next.js o función equivalente compatible con Cloudflare Pages/Workers:
- Validar JSON, campos obligatorios, email, longitudes y valores permitidos de `topic`.
- Aplicar límite de frecuencia / protección anti-spam (por IP y/o huella razonable), honeypot y límites de tamaño del body.
- Enviar un email a `dxprojectsweb@gmail.com` con el contenido escapado/seguro.
- Usar proveedor transaccional compatible con el runtime de Cloudflare (elegir y documentar proveedor).
- Guardar credenciales únicamente como secrets/env vars del entorno; nunca exponerlas con prefijo `NEXT_PUBLIC_`.
- No devolver stack traces, credenciales ni detalles internos al cliente.
- Responder 200/201 JSON al aceptar el envío, por ejemplo `{ "ok": true }`; errores 4xx para validación/rate limit y 5xx para fallas de envío.
- No insertar datos en Supabase salvo que se decida y justifique expresamente. El requerimiento inicial no exige tabla nueva.
- No afirmar entrega al destinatario si el proveedor solo confirma aceptación. La UI actualmente comunica recepción por el formulario.

### Criterios de aceptación
1. Un envío válido llega a `dxprojectsweb@gmail.com`.
2. Campos inválidos son rechazados con 4xx.
3. Honeypot/rate limit evitan spam básico.
4. Los secretos están configurados en Preview y Production como secrets, no en el bundle.
5. El frontend muestra éxito solo con respuesta 2xx y error legible si el servicio no está configurado.

## 2. Casas eventuales y salones para eventos

### Estado del frontend
- Se agregaron las categorías `Casa eventual` y `Salón de eventos` al filtro por tipo de publicación.
- Se agregaron las dos opciones al formulario de publicación de avisos.
- Las etiquetas de operación y precio se presentan como `POR ESTADÍA` / `/ estadía` y `POR EVENTO` / `/ evento`, en vez de dar a entender que son alquileres mensuales.
- Se mantiene el modelo actual de avisos y consultas.

### Compatibilidad de datos observada
En `lib/database.types.ts`, `listings.property_type` está tipado como `string`; `operation` como `"sale" | "rent"`. Por lo tanto, el frontend manda los valores de categoría en `property_type` y usa `operation="rent"` para alquiler eventual. Antes de cerrar backend, verificar constraints, triggers, validaciones, políticas y cualquier catálogo externo que pueda restringir los valores; el tipo TypeScript por sí solo no garantiza aceptación en la base.

### Trabajo backend requerido
- Verificar que altas, lectura pública, filtros, reglas de moderación y cualquier validación acepten exactamente `Casa eventual` y `Salón de eventos` como valores de `property_type`.
- Confirmar que RLS permita al propietario crear y editar estos avisos y que solo se publiquen los avisos autorizados.
- Definir qué datos específicos necesita cada categoría (capacidad, fechas disponibles, estadía mínima, servicios, reglas, etc.). No se agregaron campos nuevos porque eso requiere decisión de producto y esquema.
- No cambiar `operation` a nuevos valores sin coordinarlo con frontend; hoy sigue siendo `rent` para ambas categorías.

## 3. Punto pendiente de definición: Facebook

En el intercambio previo se mencionó “en Facebook” como parte del diferencial, pero no quedó confirmado si significa:
- publicar/enlazar cada aviso también en una página de Facebook;
- importar publicaciones de grupos o Marketplace;
- mostrar una categoría diferenciada de casas eventuales y salones que se promocionan en Facebook.

No se implementó integración con Facebook ni scraping/importación. Antes de diseñar ese flujo, pedir definición funcional y revisar permisos/API oficiales de Meta. No solicitar ni almacenar contraseñas de Facebook.

## 4. Límites de esta entrega

- No se tocó esquema, migraciones, RLS, funciones, buckets ni credenciales de Supabase.
- No se creó un endpoint backend: el frontend espera `/api/support/contact`, que Claude debe implementar.
- No se integró Facebook ni WhatsApp.
- Mantener los cambios en `feature/altora-frontend`; no desplegar producción ni fusionar a `main` sin autorización.

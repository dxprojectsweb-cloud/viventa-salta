# ALTORA — handoff backend y checklist previo a main

Rama: `feature/altora-frontend`
PR: https://github.com/dxprojectsweb-cloud/viventa-salta/pull/1
Objetivo: completar los contratos de backend y validaciones antes de integrar el frontend en `main`.

## Estado verificado al 15/12/2026

- La app usa Next.js con exportación estática (`output: "export"`) y Cloudflare Pages. No implementar Route Handlers de Next para endpoints dinámicos; usar Pages Functions en `functions/`.
- El formulario de soporte está en `app/_components/support-contact.tsx`; envía `POST /api/support/contact`.
- La Pages Function ya existe en `functions/api/support/contact.ts`, usa Resend y envía a `dxprojectsweb@gmail.com`. No está verificado todavía que el secreto `RESEND_API_KEY` exista en Cloudflare ni que un mensaje real llegue al inbox.
- La migración de tipos de propiedad ya está aplicada en Supabase. El historial remoto registra versión `20261215003646` (`event_property_types`); el constraint remoto permite exactamente `Casa`, `Departamento`, `PH`, `Terreno`, `Casa eventual` y `Salón de eventos`.
- La migración versionada en el repo ahora se llama `supabase/migrations/20261215003646_event_property_types.sql` (solo renombrada, contenido idéntico), alineada con el historial remoto. No volver a ejecutar el DDL manualmente. Detalle y resultados de prueba: `docs/backend-validation.md`.
- GitHub Actions run #49457187000 para commit `643452a`: lint, build estático y deploy de Cloudflare terminaron exitosamente. Preview confirmado: https://feature-altora-frontend.viventa-salta.pages.dev
- El workflow ya despliega pushes a `feature/altora-frontend` como Preview y pushes a `main` como Production. PRs validan, pero no despliegan.
- Los secrets de Cloudflare y Supabase que exige el workflow estaban disponibles para ese deploy exitoso. Esto NO confirma la configuración de `RESEND_API_KEY` en Cloudflare.
- El PR #1 sigue abierto y en draft. No fusionar hasta cerrar los puntos de este documento y completar la revisión visual/funcional.

## 1. Soporte por correo — cerrar integración real

### Contrato actual

`POST /api/support/contact` recibe JSON:
```json
{
  "name": "Nombre",
  "email": "persona@correo.com",
  "topic": "consulta",
  "message": "Detalle de la consulta"
}
```

Temas válidos: `consulta`, `tecnico`, `cuenta`, `publicacion`, `reclamo`, `otro`.

Destino: `dxprojectsweb@gmail.com`. WhatsApp no forma parte de esta entrega.

### Trabajo requerido

1. Confirmar en Cloudflare Pages que `RESEND_API_KEY` está cargada como **secret** en Preview y Production. Nunca pedirla ni copiarla a GitHub, código, logs o chat.
2. Verificar en Resend que el remitente `onboarding@resend.dev` está autorizado para enviar al destinatario previsto. Si el dominio de prueba no permite ese destino, configurar un dominio propio verificado y cambiar el `from`.
3. Ejecutar prueba real desde la URL Preview y confirmar tanto respuesta HTTP 200 con ID de Resend como recepción efectiva en `dxprojectsweb@gmail.com` (incluido spam). No declarar entregado si solo se obtuvo aceptación del proveedor.
4. Corregir el honeypot de extremo a extremo: el componente actual lo valida en el navegador, pero no incluye `website` en el JSON; la Pages Function espera ese campo. Enviar el valor del honeypot en el body y mantener validación server-side.
5. Añadir rate limit compartido en Cloudflare WAF para `POST /api/support/contact` (el Map actual es best-effort por isolate, no global). Documentar la regla y probar respuestas 429.
6. Comprobar respuestas: JSON inválido 400, tipo de contenido inválido 415, payload demasiado grande 413, validación 400, rate limit 429, secreto ausente 503 y error proveedor 502. No filtrar datos internos.
7. Confirmar que la UI solo informa recepción cuando el backend devuelve 2xx y que el error ofrece el mail directo.

## 2. Casas eventuales y salones de eventos

### Estado actual

- Frontend: `property_type` usa los valores `Casa eventual` y `Salón de eventos`.
- La operación sigue siendo `rent`; no agregar nuevos valores a `operation` sin coordinar el frontend.
- Las etiquetas visibles distinguen `POR ESTADÍA` y `POR EVENTO`.
- Constraint remoto de `public.listings` verificado y actualizado con ambos tipos.

### Trabajo requerido por Claude

1. Auditar el flujo completo de alta, edición, lectura pública, filtros, moderación y publicación para ambos tipos.
2. Probar inserción/edición autenticada como propietario y lectura pública de avisos publicados con datos de prueba no productivos.
3. Confirmar que RLS permite al dueño editar solo sus avisos y no permite que un usuario publique/edite avisos ajenos.
4. Verificar que formularios y validaciones no impongan campos residenciales obligatorios que no correspondan a un salón/eventual (dormitorios/baños/área). No agregar columnas hasta acordar alcance.
5. Para esta entrega, mantener un modelo de aviso común. Capacidad, fechas disponibles, estadía mínima, servicios y reglas son mejoras de producto pendientes, no requisitos de schema ya aprobados.

## 3. Facebook — definición funcional bloqueante

El pedido original mencionó “casas eventuales y salones, en Facebook”, pero no quedó determinado qué significa. No implementar scraping ni pedir credenciales.

Antes de desarrollar, confirmar con el responsable cuál de estas necesidades corresponde:
- compartir/publicar avisos en una Página de Facebook administrada por ALTORA;
- mostrar enlaces a publicaciones de Facebook ya creadas;
- importar publicaciones (requiere revisar API/permisos oficiales de Meta);
- otra mecánica.

No asumir que se trata de Marketplace o grupos. No usar automatización que viole términos de Meta.

## 4. Revisión de seguridad Supabase pendiente

La consulta de Security Advisors del proyecto remoto reportó advertencias:
- `public.create_profile_for_new_user()`: SECURITY DEFINER ejecutable por anon y authenticated.
- `public.rls_auto_enable()`: SECURITY DEFINER ejecutable por anon y authenticated.
- `public.current_member_role()`: SECURITY DEFINER ejecutable por authenticated.

Claude debe revisar cada función, su uso como trigger/RPC, y revocar EXECUTE a roles que no lo necesiten (sin romper el trigger ni la llamada legítima de RLS). La función `current_member_role()` ya tiene revoke para public/anon y grant a authenticated en el schema versionado; verificar que el remoto coincida. Revisar también si `rls_auto_enable()` debe existir en el esquema expuesto. No modificar políticas RLS en producción sin una revisión y pruebas de regresión.

## 5. Migraciones y consistencia

- No volver a ejecutar `event_property_types`: ya está aplicada remotamente.
- Investigar la diferencia entre el nombre/timestamp local `20261214120000` y el remoto `20261215003646`. Alinear el repositorio y el historial sin borrar ni reescribir migraciones aplicadas.
- Comparar `supabase/schema.sql` y todas las migraciones con el esquema remoto antes de generar nuevas migraciones.
- Ejecutar advisors de seguridad y performance; registrar hallazgos y cuáles quedan aceptados o corregidos.

## 6. Pruebas de aceptación antes de quitar draft al PR

- [ ] Registro/login y recuperación de sesión.
- [ ] Propietario crea, edita y elimina su aviso; no puede modificar avisos ajenos.
- [ ] Cliente consulta aviso publicado; no puede consultar aviso no publicado ni información privada no autorizada.
- [ ] Casas eventuales y salones: alta, edición, filtros y visualización.
- [ ] Planos 2D y enlaces 3D: validación HTTPS y render de ficha.
- [ ] Formulario de soporte: validaciones, honeypot, rate limit, proveedor y recepción real del correo.
- [ ] Formulario de licencias: envío y persistencia.
- [ ] Responsive en móvil, tablet y desktop; revisión de contraste, navegación teclado y estados vacíos.
- [ ] `npm run lint` y `npm run build` verdes en el último commit.
- [ ] Preview de Cloudflare inspeccionado y aprobado.
- [ ] Revisión de secrets/envs: ninguna credencial privada en el bundle.
- [ ] Confirmación funcional de Facebook o decisión explícita de dejarlo fuera del release.

## 7. Límites y reglas para el cierre

- No tocar `main` ni hacer deploy de producción hasta aprobación explícita del release.
- No cambiar secretos, políticas, tablas o datos productivos sin revisar impacto y contar con autorización.
- No agregar WhatsApp en esta etapa.
- No afirmar que soporte está operativo hasta comprobar un correo recibido.
- No confundir Preview con Production.

## 8. Estado del cierre de backend (15/12/2026)

Ver `docs/backend-validation.md` para cambios, pruebas ejecutadas y pendientes externos. Resumen: función de soporte endurecida y probada con 33 pruebas simuladas; migraciones nuevas de endurecimiento de funciones SECURITY DEFINER e índice (pendientes de aplicar en Supabase tras revisión); más de 90 comprobaciones de RLS y flujos en PostgreSQL local descartable. Siguen pendientes el envío real con Resend y la recepción del correo.

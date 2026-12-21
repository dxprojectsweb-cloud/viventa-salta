# ALTORA — validación de backend (actualizado 17/12/2026)

Rama: `feature/altora-frontend` (entrega en `claude-delivery`, PR #2). No se tocó `main`, no se desplegó producción y **Claude no ejecutó nada contra el Supabase remoto**.

> Convención de este documento: *Local* = PostgreSQL 16 descartable con roles y `auth` simulados, o Node local. *Remoto* = verificación en Supabase/Cloudflare/GitHub. Lo que figura como remoto y no lo hizo Claude se indica con su fuente.

## 1. Cambios

| Archivo | Cambio |
|---|---|
| `functions/api/support/contact.ts` | Mensaje conserva saltos de línea (antes se aplanaban); límite real de 16 KB aunque no haya `Content-Length` (antes un envío por fragmentos lo evadía); rechazo 403 si `Origin` no coincide; cuerpo JSON `null`/lista/número ya no provoca 500; correo más estricto en `reply_to`; timeout de 10 s a Resend; registro de diagnóstico sin secretos; 405 para métodos distintos de POST; red de seguridad 500 JSON. |
| `supabase/migrations/20261214120000_…` → `20261215003646_event_property_types.sql` | Solo renombrado para coincidir con el historial remoto. Contenido idéntico. El DDL ya está aplicado: no se vuelve a ejecutar. |
| `supabase/migrations/20261215130000_harden_security_definer_functions.sql` | Revoca EXECUTE a `anon`/`authenticated` en `create_profile_for_new_user()`, `rls_auto_enable()` y `purge_expired_demo_accounts()`; `current_member_role()` queda solo para `authenticated`. Idempotente. **Aplicada en Supabase remoto el 17/12/2026** (registrada como `20261218000957`, según el propietario, comentario del PR #2). |
| `supabase/migrations/20261215130100_inquiries_listing_index.sql` | Índice en `inquiries(listing_id)` (aviso de rendimiento: clave foránea sin índice). **Aplicada en Supabase remoto** (registrada como `20261218001111`, según el propietario). |
| `supabase/tests/*` | Arnés de pruebas para base local descartable (ver sección 3). |
| `docs/support-endpoint.md`, `docs/claude-backend-handoff.md` | Códigos de respuesta, prueba en PowerShell, estado. |

## 2. Advertencias de Security Advisors

| Función | Decisión |
|---|---|
| `create_profile_for_new_user()` | Corregida: es función de trigger; PostgreSQL comprueba EXECUTE al crear el trigger, por lo que el alta sigue funcionando (probado). |
| `rls_auto_enable()` | Corregida: existe solo en el remoto (helper de Supabase), la ejecuta su event trigger. Probado que el event trigger sigue activando RLS. |
| `current_member_role()` | **Aceptada**: las políticas RLS la evalúan con el rol de quien consulta, por lo que `authenticated` debe poder ejecutarla. Devuelve solo el rol propio y fija `search_path`. Moverla a un esquema privado exigiría reescribir políticas: no se hace sin autorización. |

Para comparar contra el remoto, ejecutar `supabase/tests/exposure-report.sql` (solo lectura) en el SQL Editor antes y después de aplicar la migración.

Sin verificar (requieren el panel de Supabase): extensión `pgcrypto` en `public`, políticas SELECT permisivas múltiples en `profile_contacts`, y "Leaked password protection" de Auth (ajuste de panel).

## 3. Pruebas ejecutadas

Entorno: PostgreSQL 16 local descartable con roles y `auth` simulados (`supabase/tests/local-stubs.sql`). Ejecutar con `PGHOST=… PGUSER=postgres ./supabase/tests/run-local.sh`. Nunca contra Supabase.

- **92 comprobaciones de RLS/flujos, todas verdes**, repetidas con las migraciones aplicadas dos veces (idempotencia):
  registro (perfil y contacto creados por el trigger; rol inválido o ausente rechazado); sesión (cada usuario edita solo lo suyo, no puede cambiar `role` ni `demo_expires_at`); publicación de los 6 tipos, incluidos `Casa eventual` y `Salón de eventos` con 0 dormitorios/baños; rechazo de tipo inválido, foto sin https, precio/superficie 0, publicar a nombre de otro, cliente o anónimo publicando; lectura pública solo de publicados y filtros; edición/baja solo del dueño; consultas (solo clientes, solo avisos publicados, visibles solo para cliente y dueño, sin edición); reseñas; licencias (anónimo y autenticado insertan, no pueden fijar `status` ni leer); permisos de funciones; purga de cuentas demo.
- **Controles negativos**: las mismas pruebas fallan sin la migración de endurecimiento y con el constraint antiguo de tipos.
- **Función de soporte: 33 pruebas con `fetch` simulado** (no envían correo real), `tsc --strict` y bundle esbuild correctos. Las mismas pruebas fallan en 12 puntos contra la versión anterior.
- GitHub Actions del commit base (`3f4de5c`) en verde: lint, build y deploy Preview.

Limitaciones: `npm run lint`/`build` no pudieron ejecutarse donde se preparó este cambio (sin `node_modules` ni red). La confirmación es el CI de GitHub tras aplicar el parche. Login/recuperación de sesión son de Supabase Auth y no se simularon; solo se probó el trigger de registro y las políticas.

## 4. Requiere intervención externa

1. Confirmar `RESEND_API_KEY` como secret en Cloudflare **Preview y Production** (nunca en chat ni Git).
2. Envío real desde el Preview + confirmar recepción en `dxprojectsweb@gmail.com` (incluido spam). Si Resend responde 403, verificar un dominio y cambiar `from`.
3. Regla de rate limiting en Cloudflare WAF para `POST /api/support/contact`.
4. Revisar y aplicar las dos migraciones nuevas en Supabase (SQL Editor), y repetir los Advisors.
5. Si se adopta la CLI de Supabase: las migraciones aplicadas por SQL Editor probablemente no están en el historial remoto. No usar `db push` a ciegas; usar `supabase migration repair`.
6. Activar "Leaked password protection" en Auth.
7. Decisión funcional sobre Facebook.

## 5. Bloquea el release

- Envío de soporte real sin confirmar.
- Migraciones de endurecimiento sin aplicar/verificar en remoto (no bloquea el funcionamiento, sí el cierre de seguridad).
- CI verde del parche, revisión visual del Preview y PR #1 aún en draft.
- Facebook: definición funcional o decisión explícita de dejarlo fuera.


## 6. Estado remoto declarado por el propietario (17/12/2026, PR #2)

No verificado por Claude; se registra como declaración con su fuente:

- Migración de endurecimiento aplicada y verificada: `anon = false` en las cuatro funciones; `authenticated = false` en `create_profile_for_new_user`, `rls_auto_enable` y `purge_expired_demo_accounts`; `authenticated = true` en `current_member_role`. El trigger `on_auth_user_created` y el event trigger `ensure_rls` siguen activos (probado con una tabla temporal, luego eliminada).
- Índice `inquiries_listing_idx` verificado.
- Cron `purge-expired-demo-accounts` desactivado y `DEFAULT` de `profiles.demo_expires_at` quitado (cron sin filas, default `NULL`). `profiles` tenía 0 filas. **Esto cierra el riesgo crítico C1** de la auditoría.
- La advertencia residual de Security Advisors por `current_member_role()` (ejecutable por `authenticated`) es **conocida e intencional**: las políticas RLS la evalúan con el rol de quien consulta. No revocar sin rediseñar las políticas.
- Pendiente de decidir: si las cuentas ya registradas antes de desactivar el cron deben conservar `demo_expires_at` (con 0 filas, no aplica).

## 7. Pruebas de esta ronda

| Prueba | Dónde | Resultado |
|---|---|---|
| 92 comprobaciones de RLS/flujos | Local | Pasaron, también con las propuestas aplicadas (regresión) |
| Pruebas de las propuestas H1, H1b, M1, límites y topes (`supabase/tests/proposals.test.sql`) | Local | Pasaron. Cazaron tres errores de borradores previos: recursión de políticas, `current_user` en `SECURITY DEFINER` y reseñas bloqueadas por aviso despublicado |
| 17 pruebas de configuración y alta (`npm test`) | Local | Pasaron |
| `tsc --strict` de los módulos nuevos de `lib/` | Local | OK |
| Lint y build | GitHub Actions | Pendiente para este cambio; el commit anterior (`01deee8`) pasó lint y build |
| Estado del Preview, envío de correos y registro real | Paneles de Cloudflare/Supabase | Pendiente: ver `docs/registro-preview.md` |

Propuestas: `docs/backend-proposals.md`. Ninguna se aplicó.

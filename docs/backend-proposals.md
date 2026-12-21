# Propuestas de backend para revisión (NO aplicadas)

Los SQL de `supabase/proposals/` **no son migraciones**: viven fuera de `supabase/migrations/` para que ninguna herramienta los ejecute sola. Se probaron únicamente en PostgreSQL local descartable (`WITH_PROPOSALS=1 ./supabase/tests/run-local.sh`). Nada se ejecutó en Supabase. Orden sugerido si se aprueban: p1, p2, p3 (cada uno es independiente e idempotente).

## H1. Las reseñas se pierden si el dueño borra el aviso

Causa: `reviews → inquiries → listings` con `ON DELETE CASCADE`. Confirmado en prueba local: la reseña de 1 estrella desaparece al borrar el aviso.

| Opción | Qué cambia | Ventajas | Desventajas |
|---|---|---|---|
| **A (recomendada)** `p1_h1_protect_reviews.sql`: el dueño solo borra avisos sin consultas; si tiene consultas, despublica | Una política RLS y una función auxiliar. Sin cambios de tablas ni datos | Sin impacto visible (el frontend no borra avisos). Reversible. La baja de cuenta sigue limpiando todo | El dueño no puede eliminar avisos con consultas (debe despublicar) |
| B: `reviews.inquiry_id` nulable con `ON DELETE SET NULL` | Cambia la clave foránea y la columna | La reseña sobrevive aun si se eliminan consulta y aviso | Cambio de esquema; reseñas sin contexto; el frontend usa `inquiry_id` para saber qué falta reseñar |
| C: borrado lógico (quitar `DELETE` a `authenticated`, usar `published`/`deleted_at`) | Permisos y un campo nuevo | Conserva todo el historial | Cambia el contrato de la API; crece la base; la baja de datos pasa por soporte |

Recomendación: A ahora (menor riesgo); B solo si se decide que las reseñas deben sobrevivir a la baja de cuentas.

Descubierto durante las pruebas (H1b, incluido en `p1`): la política de inserción de reseñas exige *ver* el aviso, por lo que **un dueño puede impedir reseñas futuras despublicando su aviso**. El complemento decide por la relación consulta-aviso y no por la visibilidad.

Las dos funciones auxiliares (`listing_has_inquiries`, `can_review_counterpart`) son `SECURITY DEFINER` con `search_path` fijo y ejecutables por `authenticated` (igual que `current_member_role()`): solo responden sobre el propio usuario y no revelan datos ajenos (probado). El Security Advisor las marcará con la misma advertencia que `current_member_role()`; es intencional. Una primera versión de A consultaba `inquiries` directamente en la política y falló con `infinite recursion detected in policy`; por eso se usa la función.

## M1. `created_at` manipulable

`p2_m1_server_created_at.sql`: trigger `BEFORE INSERT/UPDATE` en `listings`, `inquiries` y `reviews` que, para los roles de la API, fija `created_at = now()` al insertar y lo conserva al actualizar. `postgres`/`service_role` pueden seguir importando fechas históricas. No toca datos existentes. Alternativa descartada: permisos por columna (`GRANT INSERT (cols)`), porque cada columna nueva exigiría acordarse de otorgarla.

## H2. Registro abierto, moderación y abuso

| Control | ¿Dónde se resuelve? | Estado |
|---|---|---|
| Confirmación de correo | Panel Supabase: Authentication → Providers → Email | **Sin verificar**. El código ya contempla las dos situaciones (con y sin sesión) |
| Límites de registros e inicios de sesión por IP | Panel Supabase: Authentication → Rate Limits | Sin verificar |
| SMTP propio y límite de correos | Panel Supabase: Authentication → SMTP. Hoy, sin SMTP propio solo se entrega a miembros del equipo y con 2 por hora | Sin verificar (ver `docs/registro-preview.md`) |
| Longitud mínima de contraseña / protección de contraseñas filtradas | Panel Supabase (la segunda depende del plan) | Sin verificar |
| CAPTCHA (hCaptcha o Cloudflare Turnstile) | Panel (Attack Protection) **y código**: widget en el formulario y `captchaToken` en `signUp`/`signInWithPassword` | No implementado; requiere decisión visual del equipo de frontend |
| Moderación de avisos (hoy `published = true` por defecto) | Decisión de producto + cambio de código/BD (publicar en estado "pendiente") | No implementado |
| Formulario de licencias | Límites por correo y freno global (p3); contra bots, CAPTCHA | p3 propuesto |

Riesgo residual sin CAPTCHA ni moderación: cualquiera puede registrarse como propietario y publicar. Para una demo cerrada es aceptable; para producción pública conviene al menos confirmación de correo + límites de Auth + CAPTCHA.

## Límites y topes (`p3_abuse_limits_and_bounds.sql`)

- Consultas: 5 por cliente y aviso, y 20 por cliente, cada 24 horas.
- Licencias: 3 por correo cada 24 horas y freno de emergencia de 100 por hora en total. El freno global puede usarse para bloquear consultas legítimas durante esa hora; protege el almacenamiento, no reemplaza al CAPTCHA.
- Avisos: dormitorios y baños ≤ 50 (el formulario ya limita a 30), superficie ≤ 10.000.000 m². Se crean `NOT VALID` y se validan; con tablas sin datos incumplidores no hay riesgo.
- En funciones `SECURITY DEFINER` el rol de la solicitud se lee de `current_setting('role')` (en esas funciones `current_user` es el dueño). Verificar tras aplicar: enviar 4 consultas de licencia con el mismo correo; la cuarta debe rechazarse.

## Verificación después de aplicar (consultas de solo lectura)

```sql
select tgname, tgrelid::regclass from pg_trigger where not tgisinternal and tgname in
 ('listings_server_created_at','inquiries_server_created_at','reviews_server_created_at','inquiries_rate_limit','license_leads_rate_limit');
select conname, convalidated from pg_constraint where conname in ('listings_bedrooms_max','listings_bathrooms_max','listings_area_max');
select polname, pg_get_expr(polqual, polrelid) from pg_policy where polname = 'Owners delete their own listings';
```
Y correr `supabase/tests/exposure-report.sql`: las funciones nuevas deben figurar sin EXECUTE para `anon`; `listing_has_inquiries` y `can_review_counterpart` con EXECUTE solo para `authenticated`.

## Reversión

Cada archivo es reversible: `drop trigger ...`, `drop constraint ...`, y restaurar las políticas originales de `supabase/schema.sql` ("Owners delete their own listings", "Inquiry participants can review each other").

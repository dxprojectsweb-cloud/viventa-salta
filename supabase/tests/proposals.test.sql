-- Pruebas de las PROPUESTAS en supabase/proposals/ (H1, M1, limites).
-- Solo para bases locales descartables, despues de aplicar las propuestas.
\set ON_ERROR_STOP on
begin;
create schema p;
grant usage on schema p to public;

create function p.ok(label text, cond boolean) returns void language plpgsql as $$
begin if not coalesce(cond,false) then raise exception 'FALLO: %', label; end if; raise notice 'ok - %', label; end $$;
create function p.fails(label text, stmt text, pattern text default null) returns void language plpgsql as $$
declare failed boolean := false; msg text;
begin
  begin execute stmt; exception when others then failed := true; msg := sqlerrm; end;
  if not failed then raise exception 'FALLO (debia fallar): %', label; end if;
  if pattern is not null and msg !~* pattern then raise exception 'FALLO (error distinto) %: %', label, msg; end if;
  raise notice 'ok - % [%]', label, left(msg, 60);
end $$;
create function p.affected(stmt text) returns bigint language plpgsql as $$
declare n bigint; begin execute stmt; get diagnostics n = row_count; return n; end $$;
create function p.as_user(u uuid) returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claim.sub', u::text, true); execute 'set local role authenticated'; end $$;
create function p.as_anon() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claim.sub', '', true); execute 'set local role anon'; end $$;
create function p.listing(o uuid, i uuid, extra_created timestamptz default null, beds int default 1, area numeric default 100) returns void language plpgsql as $$
begin
  insert into public.listings (id, owner_id, title, description, operation, property_type, price, currency, bedrooms, bathrooms, area, address, neighborhood, latitude, longitude, image_url, created_at)
  values (i, o, 'Aviso de prueba', 'Descripcion de prueba larga', 'rent', 'Casa', 100, 'ARS', beds, 1, area, 'Calle 1', 'Centro', -24, -65, 'https://x.example/a.jpg', coalesce(extra_created, now()));
end $$;
grant execute on all functions in schema p to public;

\set o1 '''a0000000-0000-0000-0000-000000000001'''
\set o2 '''a0000000-0000-0000-0000-000000000002'''
\set c1 '''c0000000-0000-0000-0000-000000000001'''
\set c2 '''c0000000-0000-0000-0000-000000000002'''
\set la '''b0000000-0000-0000-0000-00000000000a'''
\set lb '''b0000000-0000-0000-0000-00000000000b'''
\set lc '''b0000000-0000-0000-0000-00000000000c'''

set local role supabase_auth_admin;
insert into auth.users (id,email,raw_user_meta_data) values
 (:o1,'o1@t.l','{"full_name":"Owner Uno","role":"owner"}'),
 (:o2,'o2@t.l','{"full_name":"Owner Dos","role":"owner"}'),
 (:c1,'c1@t.l','{"full_name":"Cliente Uno","role":"client"}'),
 (:c2,'c2@t.l','{"full_name":"Cliente Dos","role":"client"}');
reset role;

-- ------------------------------------------------------------------ M1
select p.as_user(:o1);
select p.listing(:o1, :la, now() + interval '10 years');
select p.ok('M1: created_at enviado por el cliente (+10 anios) se reemplaza por now()',
  (select created_at < now() + interval '1 minute' from public.listings where id = :la));
select p.affected('update public.listings set created_at = now() + interval ''5 years'', title = ''Titulo nuevo'' where id = ' || quote_literal(:la));
select p.ok('M1: el UPDATE no modifica created_at pero si los demas campos',
  (select created_at < now() + interval '1 minute' and title = 'Titulo nuevo' from public.listings where id = :la));
reset role;
insert into public.listings (id, owner_id, title, description, operation, property_type, price, currency, area, address, neighborhood, latitude, longitude, image_url, created_at)
 values ('b0000000-0000-0000-0000-0000000000f1', :o1, 'Carga historica', 'Importacion de fecha antigua', 'rent', 'Casa', 1, 'ARS', 10, 'Calle', 'Centro', -24, -65, 'https://x.example/a.jpg', '2020-01-01');
select p.ok('M1: un rol administrativo SI puede cargar fechas historicas',
  (select created_at::date = '2020-01-01' from public.listings where id = 'b0000000-0000-0000-0000-0000000000f1'));
select p.fails('M1: el trigger no se puede invocar por RPC', 'select public.enforce_server_created_at()', 'trigger');

-- ------------------------------------------------------------------ H1
select p.as_user(:o1);
select p.listing(:o1, :lb);
select p.listing(:o1, :lc);
select p.as_user(:c1);
insert into public.inquiries (listing_id, tenant_id, message) values (:lb, :c1, 'Consulta para el aviso B');
select p.as_user(:o1);
select p.ok('H1: el dueno NO puede borrar un aviso que ya recibio consultas (0 filas)',
  p.affected('delete from public.listings where id = ' || quote_literal(:lb)) = 0);
select p.ok('H1: el aviso con consultas sigue existiendo', exists (select 1 from public.listings where id = :lb));
select p.ok('H1: puede despublicarlo en su lugar',
  p.affected('update public.listings set published = false where id = ' || quote_literal(:lb)) = 1);
select p.ok('H1: SI puede borrar un aviso sin consultas',
  p.affected('delete from public.listings where id = ' || quote_literal(:lc)) = 1);
select p.as_user(:o2);
select p.ok('H1: otro dueno sigue sin poder borrar avisos ajenos (0 filas)',
  p.affected('delete from public.listings where id = ' || quote_literal(:la)) = 0);
reset role;
select p.ok('H1: listing_has_inquiries(): anon sin EXECUTE, authenticated con EXECUTE',
  not has_function_privilege('anon','public.listing_has_inquiries(uuid)','execute')
  and has_function_privilege('authenticated','public.listing_has_inquiries(uuid)','execute'));
select p.as_user(:o2);
select p.ok('H1: la funcion no revela consultas de avisos ajenos (otro dueno recibe false)',
  public.listing_has_inquiries(:lb) = false);
select p.as_user(:c1);
select p.ok('H1: un cliente tampoco obtiene informacion (false)', public.listing_has_inquiries(:lb) = false);
reset role;
-- La resena de una consulta ya no se puede borrar via borrado de aviso
select p.as_user(:c1);
select p.ok('H1b: el cliente puede reseñar aunque el dueno haya despublicado el aviso',
  p.affected(format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) select id, %L, %L, 1, 'Resena negativa' from public.inquiries limit 1$q$, :c1, :o1)) = 1);
select p.as_user(:o1);
select p.affected('delete from public.listings where id = ' || quote_literal(:lb));
reset role;
select p.ok('H1: la resena negativa sobrevive al intento de borrar el aviso', (select count(*) from public.reviews) = 1);
reset role;
create temp table inqx as select id from public.inquiries where listing_id = :lb limit 1;
grant select on inqx to public;
select p.as_user(:c2);
select p.fails('H1b: un tercero sigue sin poder reseñar una consulta ajena',
  format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inqx), %L, %L, 1, 'Resena de un tercero')$q$, :c2, :o1), 'row-level security');
select p.ok('H1b: can_review_counterpart() es false para quien no participa',
  public.can_review_counterpart((select id from inqx), :o1) = false);
reset role;
select p.ok('H1b: can_review_counterpart() sin EXECUTE para anon',
  not has_function_privilege('anon','public.can_review_counterpart(uuid,uuid)','execute'));
-- El borrado de una CUENTA sigue limpiando todo (cuentas demo / baja de usuario)
delete from auth.users where id = :o1;
select p.ok('H1: eliminar la cuenta sigue borrando en cascada', (select count(*) from public.listings where owner_id = :o1) = 0);

-- ------------------------------------------------------------------ Limites de consultas
select p.as_user(:o2);
select p.listing(:o2, '1b000000-0000-0000-0000-000000000001');
select p.listing(:o2, '1b000000-0000-0000-0000-000000000002');
select p.as_user(:c2);
insert into public.inquiries (listing_id, tenant_id, message)
  select '1b000000-0000-0000-0000-000000000001', :c2, 'Consulta numero ' || g from generate_series(1,5) g;
select p.fails('Limite: la 6.a consulta al mismo aviso en 24 h es rechazada',
  format($q$insert into public.inquiries (listing_id, tenant_id, message) values ('1b000000-0000-0000-0000-000000000001', %L, 'Consulta numero 6')$q$, :c2), 'varias consultas');
select p.ok('Limite: sigue pudiendo consultar OTRO aviso',
  p.affected(format($q$insert into public.inquiries (listing_id, tenant_id, message) values ('1b000000-0000-0000-0000-000000000002', %L, 'Consulta a otro aviso')$q$, :c2)) = 1);

-- ------------------------------------------------------------------ Limites de licencias
select p.as_anon();
select p.ok('Licencias: 3 consultas del mismo correo en 24 h se aceptan',
  p.affected($q$insert into public.license_leads (company, contact_name, email, license_model, message)
     select 'Empresa', 'Contacto', 'Spam@Test.local', 'use', 'Mensaje de prueba numero ' || g from generate_series(1,3) g$q$) = 3);
select p.fails('Licencias: la 4.a del mismo correo (aunque cambie mayusculas) es rechazada',
  $q$insert into public.license_leads (company, contact_name, email, license_model, message) values ('Empresa','Contacto','spam@test.local','use','Mensaje de prueba cuarto')$q$, 'Ya recibimos');
select p.ok('Licencias: otro correo se acepta',
  p.affected($q$insert into public.license_leads (company, contact_name, email, license_model, message) values ('Otra','Contacto','otra@test.local','api','Mensaje de otra empresa')$q$) = 1);
reset role;
insert into public.license_leads (company, contact_name, email, license_model, message)
  select 'Bulk', 'Bulk', 'bulk' || g || '@t.l', 'use', 'Mensaje masivo numero ' || g from generate_series(1,100) g;
select p.as_anon();
select p.fails('Licencias: freno global de 100 por hora',
  $q$insert into public.license_leads (company, contact_name, email, license_model, message) values ('Nueva','Contacto','nuevo@test.local','use','Mensaje durante el freno')$q$, 'muchas consultas');
select p.as_user(:c1);
select p.fails('Licencias: el limite tambien aplica a authenticated',
  $q$insert into public.license_leads (company, contact_name, email, license_model, message) values ('Nueva','Contacto','nuevo2@test.local','use','Mensaje durante el freno')$q$, 'muchas consultas');
select p.fails('Licencias: sigue sin poder leerse la tabla', 'select * from public.license_leads', 'permission denied');
reset role;

-- ------------------------------------------------------------------ Topes numericos
select p.as_user(:o2);
select p.fails('Tope: 51 dormitorios', format($q$select p.listing(%L, gen_random_uuid(), null, 51)$q$, :o2), 'listings_bedrooms_max');
select p.fails('Tope: superficie 10.000.001 m2', format($q$select p.listing(%L, gen_random_uuid(), null, 1, 10000001)$q$, :o2), 'listings_area_max');
select p.ok('Tope: 50 dormitorios y 10.000.000 m2 siguen permitidos',
  (select p.listing(:o2, gen_random_uuid(), null, 50, 10000000)) is not null);
reset role;
select p.ok('Constraints validadas', (select count(*) from pg_constraint where conname in ('listings_bedrooms_max','listings_bathrooms_max','listings_area_max') and convalidated) = 3);

-- ------------------------------------------------------------------ Permisos de las funciones nuevas
select p.ok('Funciones nuevas: anon/authenticated sin EXECUTE',
  not has_function_privilege('anon','public.limit_license_leads()','execute')
  and not has_function_privilege('authenticated','public.limit_license_leads()','execute')
  and not has_function_privilege('authenticated','public.limit_inquiries()','execute')
  and not has_function_privilege('authenticated','public.enforce_server_created_at()','execute'));

rollback;
\echo
\echo 'PRUEBAS DE PROPUESTAS: TODAS PASARON (transaccion revertida)'

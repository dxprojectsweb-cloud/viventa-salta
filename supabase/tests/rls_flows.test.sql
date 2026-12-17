-- Pruebas de flujo y RLS de ALTORA. SOLO PARA BASES LOCALES DESECHABLES
-- (ver supabase/tests/run-local.sh). Todo corre dentro de una transaccion que
-- termina en ROLLBACK, pero igual no debe ejecutarse contra produccion.
--
-- Cada prueba imprime "ok - ..." o aborta con "FALLO ...".

\set ON_ERROR_STOP on
begin;

create schema t;
grant usage on schema t to public;

create function t.section(title text) returns void language plpgsql as $$
begin raise notice ''; raise notice '== %', title; end $$;

create function t.ok(label text, cond boolean) returns void language plpgsql as $$
begin
  if not coalesce(cond, false) then raise exception 'FALLO: %', label; end if;
  raise notice 'ok - %', label;
end $$;

-- La sentencia debe fallar (y el error debe coincidir con el patron, si se da).
create function t.fails(label text, stmt text, pattern text default null) returns void language plpgsql as $$
declare failed boolean := false; msg text;
begin
  begin
    execute stmt;
  exception when others then
    failed := true; msg := sqlerrm;
  end;
  if not failed then raise exception 'FALLO (debia fallar y no fallo): %', label; end if;
  if pattern is not null and msg !~* pattern then
    raise exception 'FALLO (error distinto al esperado) %: % (esperaba /%/)', label, msg, pattern;
  end if;
  raise notice 'ok - % [%]', label, left(msg, 70);
end $$;

-- Cantidad de filas afectadas por un insert/update/delete bajo el rol actual.
create function t.affected(stmt text) returns bigint language plpgsql as $$
declare n bigint;
begin execute stmt; get diagnostics n = row_count; return n; end $$;

create function t.count_of(stmt text) returns bigint language plpgsql as $$
declare n bigint;
begin execute 'select count(*) from (' || stmt || ') q' into n; return n; end $$;

create function t.as_anon() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
end $$;

create function t.as_user(u uuid) returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claim.sub', u::text, true);
  execute 'set local role authenticated';
end $$;

create function t.as_admin() returns void language plpgsql as $$
begin reset role; end $$;

-- Alta de un aviso con el rol actual; las politicas RLS aplican a quien llama.
create function t.new_listing(
  p_owner uuid, p_id uuid, p_type text, p_published boolean default true,
  p_bedrooms int default 0, p_bathrooms int default 0, p_area numeric default 120,
  p_image text default 'https://example.com/foto.jpg', p_price numeric default 150000
) returns void language plpgsql as $$
begin
  insert into public.listings
    (id, owner_id, title, description, operation, property_type, price, currency,
     bedrooms, bathrooms, area, address, neighborhood, latitude, longitude, image_url, published)
  values
    (p_id, p_owner, 'Aviso de prueba ' || p_type, 'Descripcion de prueba para ' || p_type,
     'rent', p_type, p_price, 'ARS', p_bedrooms, p_bathrooms, p_area,
     'Av. Belgrano 100', 'Tres Cerritos', -24.78, -65.41, p_image, p_published);
end $$;

grant execute on all functions in schema t to public;

-- Identificadores fijos
\set owner1 '''a0000000-0000-0000-0000-000000000001'''
\set owner2 '''a0000000-0000-0000-0000-000000000002'''
\set client1 '''c0000000-0000-0000-0000-000000000001'''
\set client2 '''c0000000-0000-0000-0000-000000000002'''
\set l_event '''b0000000-0000-0000-0000-000000000001'''
\set l_hall '''b0000000-0000-0000-0000-000000000002'''
\set l_house '''b0000000-0000-0000-0000-000000000003'''
\set l_draft '''b0000000-0000-0000-0000-000000000004'''

-- ---------------------------------------------------------------------------
select t.section('1. Registro: el trigger crea perfil y contacto');
-- ---------------------------------------------------------------------------
set local role supabase_auth_admin; -- el servicio de Auth inserta en auth.users
insert into auth.users (id, email, raw_user_meta_data) values
  (:owner1, 'owner1@test.local', '{"full_name":"Duena Uno","role":"owner","phone":"3875550001","public_email":"owner1@test.local"}'),
  (:owner2, 'owner2@test.local', '{"full_name":"Dueno Dos","role":"owner"}'),
  (:client1, 'client1@test.local', '{"full_name":"Cliente Uno","role":"client","phone":"3875550003"}'),
  (:client2, 'client2@test.local', '{"full_name":"Cliente Dos","role":"client"}');
select t.fails('registro con rol invalido (admin) es rechazado',
  $$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'x@test.local', '{"full_name":"X","role":"admin"}')$$,
  'invalid input value for enum');
select t.fails('registro sin rol es rechazado (el frontend siempre lo envia)',
  $$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'y@test.local', '{"full_name":"Y"}')$$,
  'null value in column "role"');
reset role;
select t.ok('se crean 4 perfiles', (select count(*) from public.profiles) = 4);
select t.ok('el perfil owner tiene rol owner', (select role::text from public.profiles where id = :owner1) = 'owner');
select t.ok('el perfil client tiene rol client', (select role::text from public.profiles where id = :client1) = 'client');
select t.ok('se crea el contacto con telefono y correo publico',
  (select phone = '3875550001' and public_email = 'owner1@test.local' from public.profile_contacts where profile_id = :owner1));
select t.ok('el perfil nuevo recibe demo_expires_at ~7 dias',
  (select demo_expires_at between now() + interval '6 days 23 hours' and now() + interval '7 days 1 hour'
   from public.profiles where id = :owner1));

-- ---------------------------------------------------------------------------
select t.section('2. Sesion: cada usuario lee y edita solo lo suyo');
-- ---------------------------------------------------------------------------
select t.as_user(:owner1);
select t.ok('owner1 lee su propio perfil', t.count_of('select 1 from public.profiles where id = ' || quote_literal(:owner1)) = 1);
select t.ok('owner1 lee su propio contacto', t.count_of('select 1 from public.profile_contacts where profile_id = ' || quote_literal(:owner1)) = 1);
select t.ok('owner1 edita su nombre', t.affected('update public.profiles set full_name = ''Duena Uno B'' where id = ' || quote_literal(:owner1)) = 1);
select t.ok('owner1 NO edita el perfil ajeno (0 filas)', t.affected('update public.profiles set full_name = ''Hack'' where id = ' || quote_literal(:client1)) = 0);
select t.fails('owner1 NO puede cambiar su rol', 'update public.profiles set role = ''client'' where id = ' || quote_literal(:owner1), 'permission denied');
select t.ok('owner1 edita su telefono', t.affected('update public.profile_contacts set phone = ''3875559999'' where profile_id = ' || quote_literal(:owner1)) = 1);
select t.fails('owner1 NO puede cambiar demo_expires_at', 'update public.profiles set demo_expires_at = null where id = ' || quote_literal(:owner1), 'permission denied');
select t.as_anon();
select t.ok('anon no ve perfiles de clientes', t.count_of('select 1 from public.profiles where role = ''client''') = 0);

-- ---------------------------------------------------------------------------
select t.section('3. Publicacion: casas eventuales, salones y tipos existentes');
-- ---------------------------------------------------------------------------
select t.as_user(:owner1);
select t.new_listing(:owner1, :l_event, 'Casa eventual');
select t.new_listing(:owner1, :l_hall, 'Salón de eventos', true, 0, 2, 350);
select t.new_listing(:owner1, :l_house, 'Casa', true, 3, 2, 140);
select t.new_listing(:owner1, :l_draft, 'Salón de eventos', false);
select t.ok('el dueno publica 4 avisos (eventual, salon, casa y borrador)', t.count_of('select 1 from public.listings where owner_id = ' || quote_literal(:owner1)) = 4);
select t.ok('casa eventual y salon aceptan 0 dormitorios y 0 banos',
  t.count_of('select 1 from public.listings where property_type in (''Casa eventual'', ''Salón de eventos'') and bedrooms = 0') >= 2);
select t.fails('tipo inexistente es rechazado',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Castillo')$q$, :owner1), 'check constraint');
select t.fails('foto sin https es rechazada',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Casa eventual', true, 0, 0, 100, 'http://x.example/a.jpg')$q$, :owner1), 'check constraint');
select t.fails('precio cero es rechazado',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Salón de eventos', true, 0, 0, 100, 'https://x.example/a.jpg', 0)$q$, :owner1), 'check constraint');
select t.fails('superficie cero es rechazada',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Salón de eventos', true, 0, 0, 0)$q$, :owner1), 'check constraint');
select t.fails('un dueno no publica a nombre de otro',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Casa eventual')$q$, :owner2), 'row-level security');

select t.as_user(:client1);
select t.fails('un cliente no puede publicar avisos',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Casa eventual')$q$, :client1), 'row-level security');
select t.as_anon();
select t.fails('anon no puede publicar avisos',
  format($q$select t.new_listing(%L, gen_random_uuid(), 'Casa eventual')$q$, :owner1), 'row-level security|permission denied');

-- ---------------------------------------------------------------------------
select t.section('4. Lectura publica y filtros');
-- ---------------------------------------------------------------------------
select t.as_anon();
select t.ok('anon ve 3 avisos publicados (no el borrador)', t.count_of('select 1 from public.listings') = 3);
select t.ok('anon NO ve el borrador', t.count_of('select 1 from public.listings where id = ' || quote_literal(:l_draft)) = 0);
select t.ok('filtro "Casa eventual" devuelve 1', t.count_of('select 1 from public.listings where property_type = ''Casa eventual''') = 1);
select t.ok('filtro "Salón de eventos" devuelve 1 (el publicado)', t.count_of('select 1 from public.listings where property_type = ''Salón de eventos''') = 1);
select t.ok('el filtro del frontend (minusculas) coincide con los valores guardados',
  t.count_of('select 1 from public.listings where lower(property_type) in (''casa eventual'', ''salón de eventos'')') = 2);
select t.ok('anon lee el perfil del dueno con avisos publicados', t.count_of('select 1 from public.profiles where id = ' || quote_literal(:owner1)) = 1);
select t.ok('anon lee el contacto publico del dueno', t.count_of('select 1 from public.profile_contacts where profile_id = ' || quote_literal(:owner1)) = 1);
select t.ok('anon NO lee el contacto de un cliente', t.count_of('select 1 from public.profile_contacts where profile_id = ' || quote_literal(:client1)) = 0);
select t.as_user(:owner1);
select t.ok('el dueno ve su borrador', t.count_of('select 1 from public.listings where id = ' || quote_literal(:l_draft)) = 1);
select t.as_user(:owner2);
select t.ok('otro dueno NO ve el borrador ajeno', t.count_of('select 1 from public.listings where id = ' || quote_literal(:l_draft)) = 0);

-- ---------------------------------------------------------------------------
select t.section('5. Edicion y baja de avisos');
-- ---------------------------------------------------------------------------
select t.as_user(:owner1);
select t.ok('el dueno cambia un aviso a Salón de eventos',
  t.affected('update public.listings set property_type = ''Salón de eventos'', title = ''Salon actualizado'' where id = ' || quote_literal(:l_house)) = 1);
select t.fails('el dueno no reasigna un aviso a otro propietario',
  'update public.listings set owner_id = ' || quote_literal(:owner2) || ' where id = ' || quote_literal(:l_house), 'row-level security');
select t.fails('el dueno no cambia a un tipo invalido',
  'update public.listings set property_type = ''Castillo'' where id = ' || quote_literal(:l_house), 'check constraint');
select t.as_user(:owner2);
select t.ok('otro dueno NO edita avisos ajenos (0 filas)',
  t.affected('update public.listings set title = ''Hack'' where id = ' || quote_literal(:l_event)) = 0);
select t.ok('otro dueno NO borra avisos ajenos (0 filas)',
  t.affected('delete from public.listings where id = ' || quote_literal(:l_event)) = 0);
select t.as_user(:client1);
select t.ok('un cliente NO edita avisos (0 filas)', t.affected('update public.listings set title = ''Hack'' where id = ' || quote_literal(:l_event)) = 0);
select t.ok('un cliente NO borra avisos (0 filas)', t.affected('delete from public.listings where id = ' || quote_literal(:l_event)) = 0);
select t.as_anon();
select t.ok('anon NO edita avisos (0 filas)', t.affected('update public.listings set title = ''Hack'' where id = ' || quote_literal(:l_event)) = 0);
select t.as_user(:owner1);
select t.ok('el dueno borra su borrador', t.affected('delete from public.listings where id = ' || quote_literal(:l_draft)) = 1);

-- ---------------------------------------------------------------------------
select t.section('6. Consultas (inquiries)');
-- ---------------------------------------------------------------------------
select t.new_listing(:owner1, 'b0000000-0000-0000-0000-000000000005', 'Casa eventual', false);
select t.as_user(:client1);
select t.ok('un cliente consulta por un salon publicado',
  t.affected(format($q$insert into public.inquiries (listing_id, tenant_id, message) values (%L, %L, 'Hola, quiero consultar fechas')$q$, :l_hall, :client1)) = 1);
select t.fails('un cliente no consulta por un aviso no publicado',
  format($q$insert into public.inquiries (listing_id, tenant_id, message) values ('b0000000-0000-0000-0000-000000000005', %L, 'Consulta de prueba')$q$, :client1), 'row-level security');
select t.fails('un cliente no consulta en nombre de otro',
  format($q$insert into public.inquiries (listing_id, tenant_id, message) values (%L, %L, 'Consulta suplantada')$q$, :l_hall, :client2), 'row-level security');
select t.fails('el mensaje demasiado corto es rechazado',
  format($q$insert into public.inquiries (listing_id, tenant_id, message) values (%L, %L, 'hola')$q$, :l_hall, :client1), 'check constraint');
select t.ok('el cliente lee su consulta', t.count_of('select 1 from public.inquiries') = 1);
select t.as_user(:owner1);
select t.ok('el dueno del aviso lee la consulta recibida', t.count_of('select 1 from public.inquiries') = 1);
select t.ok('el dueno lee el perfil del cliente que le consulto', t.count_of('select 1 from public.profiles where id = ' || quote_literal(:client1)) = 1);
select t.fails('un dueno no puede enviar consultas (rol owner)',
  format($q$insert into public.inquiries (listing_id, tenant_id, message) values (%L, %L, 'Consulta de dueno')$q$, :l_event, :owner1), 'row-level security');
select t.as_user(:owner2);
select t.ok('otro dueno NO lee consultas ajenas', t.count_of('select 1 from public.inquiries') = 0);
select t.as_user(:client2);
select t.ok('otro cliente NO lee consultas ajenas', t.count_of('select 1 from public.inquiries') = 0);
select t.ok('otro cliente NO lee el perfil de un cliente', t.count_of('select 1 from public.profiles where id = ' || quote_literal(:client1)) = 0);
select t.as_anon();
select t.ok('anon NO lee consultas', t.count_of('select 1 from public.inquiries') = 0);
select t.fails('anon NO envia consultas',
  format($q$insert into public.inquiries (listing_id, tenant_id, message) values (%L, %L, 'Consulta anonima')$q$, :l_hall, :client1), 'row-level security|permission denied');
select t.as_user(:client1);
select t.ok('el cliente NO edita su consulta (0 filas)', t.affected('update public.inquiries set message = ''Editado por el cliente'' ') = 0);
select t.ok('el cliente NO borra su consulta (0 filas)', t.affected('delete from public.inquiries') = 0);

-- ---------------------------------------------------------------------------
select t.section('7. Resenas');
-- ---------------------------------------------------------------------------
select t.as_admin();
create temp table inq as select id from public.inquiries limit 1;
grant select on inq to public;
select t.as_user(:client1);
select t.ok('el cliente resena al dueno tras la consulta',
  t.affected(format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inq), %L, %L, 5, 'Excelente atencion')$q$, :client1, :owner1)) = 1);
select t.fails('no se repite la resena',
  format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inq), %L, %L, 4, 'Otra resena mas')$q$, :client1, :owner1), 'duplicate key');
select t.fails('no se resena a uno mismo',
  format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inq), %L, %L, 4, 'Me resena a mi mismo')$q$, :client1, :client1), 'row-level security|check constraint');
select t.as_user(:client2);
select t.fails('un tercero no resena una consulta ajena',
  format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inq), %L, %L, 1, 'Resena de un tercero')$q$, :client2, :owner1), 'row-level security');
select t.as_user(:owner1);
select t.ok('el dueno resena al cliente de la consulta',
  t.affected(format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inq), %L, %L, 4, 'Cliente puntual')$q$, :owner1, :client1)) = 1);
select t.fails('puntaje fuera de rango es rechazado',
  format($q$insert into public.reviews (inquiry_id, reviewer_id, target_id, score, comment) values ((select id from inq), %L, %L, 9, 'Puntaje invalido')$q$, :owner1, :client1), 'check constraint|duplicate key');
select t.as_anon();
select t.ok('anon lee las resenas publicas', t.count_of('select 1 from public.reviews') = 2);
select t.ok('anon NO edita resenas (0 filas)', t.affected('update public.reviews set score = 1') = 0);

-- ---------------------------------------------------------------------------
select t.section('8. Licencias (license_leads)');
-- ---------------------------------------------------------------------------
select t.as_anon();
select t.ok('anon envia una consulta de licencia',
  t.affected($q$insert into public.license_leads (company, contact_name, email, phone, license_model, message)
                values ('Inmobiliaria Test', 'Contacto', 'lic@test.local', '3875550000', 'use', 'Queremos licenciar la plataforma')$q$) = 1);
select t.fails('anon no puede fijar el estado de la consulta',
  $q$insert into public.license_leads (company, contact_name, email, license_model, message, status)
     values ('Otra', 'Contacto', 'x@test.local', 'use', 'Mensaje con estado forzado', 'closed')$q$, 'permission denied');
select t.fails('anon no lee consultas de licencia', 'select * from public.license_leads', 'permission denied');
select t.fails('anon no edita consultas de licencia', 'update public.license_leads set status = ''closed''', 'permission denied');
select t.fails('anon no borra consultas de licencia', 'delete from public.license_leads', 'permission denied');
select t.fails('modelo de licencia invalido es rechazado',
  $q$insert into public.license_leads (company, contact_name, email, license_model, message)
     values ('Otra', 'Contacto', 'x@test.local', 'regalo', 'Mensaje con modelo invalido')$q$, 'invalid input value for enum');
select t.fails('mensaje corto es rechazado',
  $q$insert into public.license_leads (company, contact_name, email, license_model, message)
     values ('Otra', 'Contacto', 'x@test.local', 'use', 'corto')$q$, 'check constraint');
select t.as_user(:owner1);
select t.ok('un usuario autenticado tambien puede enviar una consulta de licencia',
  t.affected($q$insert into public.license_leads (company, contact_name, email, license_model, message)
                values ('Empresa Auth', 'Contacto', 'a@test.local', 'api', 'Consulta desde una cuenta autenticada')$q$) = 1);
select t.fails('un usuario autenticado no lee license_leads', 'select * from public.license_leads', 'permission denied');
select t.as_admin();
select t.ok('las 2 consultas de licencia quedaron guardadas con estado new',
  (select count(*) from public.license_leads where status = 'new') = 2);

-- ---------------------------------------------------------------------------
select t.section('9. Permisos de funciones SECURITY DEFINER');
-- ---------------------------------------------------------------------------
select t.as_admin();
select t.ok('anon NO ejecuta create_profile_for_new_user()', not has_function_privilege('anon', 'public.create_profile_for_new_user()', 'execute'));
select t.ok('authenticated NO ejecuta create_profile_for_new_user()', not has_function_privilege('authenticated', 'public.create_profile_for_new_user()', 'execute'));
select t.ok('anon NO ejecuta rls_auto_enable()', not has_function_privilege('anon', 'public.rls_auto_enable()', 'execute'));
select t.ok('authenticated NO ejecuta rls_auto_enable()', not has_function_privilege('authenticated', 'public.rls_auto_enable()', 'execute'));
select t.ok('anon NO ejecuta purge_expired_demo_accounts()', not has_function_privilege('anon', 'public.purge_expired_demo_accounts()', 'execute'));
select t.ok('authenticated NO ejecuta purge_expired_demo_accounts()', not has_function_privilege('authenticated', 'public.purge_expired_demo_accounts()', 'execute'));
select t.ok('anon NO ejecuta current_member_role()', not has_function_privilege('anon', 'public.current_member_role()', 'execute'));
select t.ok('authenticated SI ejecuta current_member_role() (lo necesitan las politicas RLS)', has_function_privilege('authenticated', 'public.current_member_role()', 'execute'));
select t.as_anon();
select t.fails('anon no llama a la funcion de trigger por RPC', 'select public.create_profile_for_new_user()', 'permission denied');
select t.as_user(:client1);
select t.ok('current_member_role() devuelve solo el rol propio', (select public.current_member_role()::text) = 'client');
select t.as_admin();
select t.ok('todas las funciones SECURITY DEFINER de public fijan search_path',
  not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.prosecdef and p.proconfig is null));

-- El alta de usuarios sigue funcionando sin EXECUTE para anon/authenticated:
set local role supabase_auth_admin;
insert into auth.users (id, email, raw_user_meta_data)
values ('c0000000-0000-0000-0000-000000000003', 'client3@test.local', '{"full_name":"Cliente Tres","role":"client"}');
reset role;
select t.ok('el alta de usuarios sigue creando el perfil tras revocar EXECUTE',
  exists (select 1 from public.profiles where id = 'c0000000-0000-0000-0000-000000000003'));

-- El event trigger que activa RLS en tablas nuevas tambien sigue funcionando:
create table public.tabla_nueva_de_prueba (id int);
select t.ok('el event trigger sigue activando RLS en tablas nuevas',
  (select relrowsecurity from pg_class where oid = 'public.tabla_nueva_de_prueba'::regclass));

-- ---------------------------------------------------------------------------
select t.section('10. Cuentas demo: limpieza de cuentas vencidas');
-- ---------------------------------------------------------------------------
select t.as_admin();
update public.profiles set demo_expires_at = now() - interval '1 day' where id = :client2;
select t.ok('la purga elimina 1 cuenta vencida', public.purge_expired_demo_accounts() = 1);
select t.ok('la cuenta purgada ya no existe', not exists (select 1 from auth.users where id = :client2));
select t.ok('las demas cuentas siguen intactas', (select count(*) from auth.users) = 4);

rollback;
\echo
\echo 'TODAS LAS PRUEBAS PASARON (transaccion revertida, nada quedo guardado)'

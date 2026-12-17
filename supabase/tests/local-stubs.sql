-- SOLO PARA BASES LOCALES DESECHABLES. No ejecutar en Supabase.
-- Emula lo minimo de Supabase que necesitan schema.sql, las migraciones y las
-- pruebas: roles, esquema auth, auth.uid(), permisos por defecto sobre public,
-- un esquema cron de mentira y el objeto rls_auto_enable() que crea Supabase.

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role', 'supabase_auth_admin'] loop
    if not exists (select 1 from pg_roles where rolname = r) then
      execute format('create role %I nologin', r);
    end if;
  end loop;
end
$$;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Igual que Supabase: el usuario sale del claim "sub" del JWT de la peticion.
create or replace function auth.uid()
returns uuid
language sql
stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

grant usage on schema auth to anon, authenticated, service_role, supabase_auth_admin;
grant execute on function auth.uid() to anon, authenticated, service_role, supabase_auth_admin;
grant insert, select on auth.users to supabase_auth_admin;

-- Permisos por defecto de Supabase sobre el esquema public (tablas, secuencias
-- y funciones nuevas quedan accesibles para anon y authenticated; RLS decide).
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- pg_cron de mentira: la migracion de cuentas demo programa una tarea.
create schema if not exists cron;
create table if not exists cron.job (jobid serial primary key, jobname text, schedule text, command text);
create or replace function cron.schedule(job_name text, schedule text, command text)
returns bigint language sql as $$
  insert into cron.job (jobname, schedule, command) values (job_name, schedule, command) returning jobid::bigint
$$;
create or replace function cron.unschedule(job_id bigint)
returns boolean language sql as $$ delete from cron.job where jobid = job_id returning true $$;

-- Objeto que existe en el proyecto Supabase real y no esta en schema.sql:
-- funcion SECURITY DEFINER de un event trigger que activa RLS en tablas nuevas.
create or replace function public.rls_auto_enable()
returns event_trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare cmd record;
begin
  for cmd in
    select * from pg_event_trigger_ddl_commands()
    where command_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      and object_type in ('table', 'partitioned table')
      and schema_name = 'public'
  loop
    execute format('alter table if exists %s enable row level security', cmd.object_identity);
  end loop;
end
$$;

drop event trigger if exists ensure_rls;
create event trigger ensure_rls on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function public.rls_auto_enable();

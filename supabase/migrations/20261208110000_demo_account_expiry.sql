-- Cuentas de demostracion con vencimiento (OPCIONAL: solo para entornos de demo).
--
-- Toda cuenta que se registre despues de ejecutar este archivo vence a los 7 dias y
-- se elimina sola, junto con sus avisos, consultas y resenas (los borrados se
-- propagan por "on delete cascade"). Las cuentas que ya existen NO vencen.
--
-- Para conservar una cuenta nueva:
--   update public.profiles set demo_expires_at = null where id = '<uuid del usuario>';
-- Para cambiar la duracion de las cuentas nuevas (ej. 3 dias):
--   alter table public.profiles alter column demo_expires_at set default (now() + interval '3 days');
-- Para apagar la limpieza automatica:
--   select cron.unschedule('purge-expired-demo-accounts');
--
-- No ejecutar en una base con usuarios reales que deban conservarse.

-- Sin valor por defecto al crear la columna: las cuentas existentes quedan protegidas (null).
alter table public.profiles
  add column if not exists demo_expires_at timestamptz;

-- A partir de ahora, las cuentas nuevas vencen a los 7 dias.
alter table public.profiles
  alter column demo_expires_at set default (now() + interval '7 days');

create index if not exists profiles_demo_expires_idx
  on public.profiles (demo_expires_at)
  where demo_expires_at is not null;

-- Los usuarios no pueden cambiar su propio vencimiento: los permisos de UPDATE sobre
-- profiles ya estan limitados por columna (solo full_name).

create or replace function public.purge_expired_demo_accounts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  with gone as (
    delete from auth.users u
    using public.profiles p
    where p.id = u.id
      and p.demo_expires_at is not null
      and p.demo_expires_at < now()
    returning u.id
  )
  select count(*) into removed from gone;
  return removed;
end;
$$;

revoke all on function public.purge_expired_demo_accounts() from public, anon, authenticated;

-- Limpieza automatica cada hora (minuto 17) con pg_cron.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.unschedule(jobid) from cron.job where jobname = 'purge-expired-demo-accounts';
select cron.schedule(
  'purge-expired-demo-accounts',
  '17 * * * *',
  'select public.purge_expired_demo_accounts()'
);

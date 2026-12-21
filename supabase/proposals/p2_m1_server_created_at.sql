-- PROPUESTA M1 (NO es una migracion; no se ejecuta sola).
--
-- Problema: listings, inquiries y reviews aceptan el created_at enviado por el
-- cliente; un dueno puede poner una fecha futura y quedar siempre primero.
--
-- Solucion: un trigger BEFORE INSERT/UPDATE que, para los roles de la API
-- (anon, authenticated), fija created_at = now() al insertar y lo conserva al
-- actualizar. Los roles administrativos (postgres, service_role, SQL Editor)
-- pueden seguir cargando fechas historicas. No toca datos existentes.
-- No es SECURITY DEFINER y no es invocable por RPC.

create or replace function public.enforce_server_created_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.created_at := now();
    else
      new.created_at := old.created_at;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_server_created_at() from public, anon, authenticated;

drop trigger if exists listings_server_created_at on public.listings;
create trigger listings_server_created_at
  before insert or update on public.listings
  for each row execute function public.enforce_server_created_at();

drop trigger if exists inquiries_server_created_at on public.inquiries;
create trigger inquiries_server_created_at
  before insert or update on public.inquiries
  for each row execute function public.enforce_server_created_at();

drop trigger if exists reviews_server_created_at on public.reviews;
create trigger reviews_server_created_at
  before insert or update on public.reviews
  for each row execute function public.enforce_server_created_at();

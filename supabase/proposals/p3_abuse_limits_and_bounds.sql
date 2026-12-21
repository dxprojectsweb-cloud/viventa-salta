-- PROPUESTA (NO es una migracion; no se ejecuta sola): limites proporcionales.
--
-- 1) Consultas: maximo 5 por cliente y aviso, y 20 por cliente, cada 24 horas.
-- 2) Licencias (formulario publico): maximo 3 por correo cada 24 horas y un freno
--    de emergencia de 100 consultas por hora en total. El freno global protege el
--    almacenamiento ante inundaciones, pero un atacante podria usarlo para impedir
--    consultas legitimas durante esa hora; la defensa real contra bots es un
--    CAPTCHA (ver docs/backend-proposals.md).
-- 3) Topes numericos en avisos (el formulario ya limita dormitorios y banos a 30).
--    Se agregan NOT VALID y se validan aparte, para no bloquear por datos viejos.
--
-- Los limites aplican solo a los roles de la API (anon, authenticated).

create or replace function public.limit_inquiries()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  same_listing integer;
  total_today integer;
begin
  if current_user in ('anon', 'authenticated') then
    select count(*) filter (where listing_id = new.listing_id), count(*)
      into same_listing, total_today
    from public.inquiries
    where tenant_id = new.tenant_id and created_at > now() - interval '24 hours';

    if same_listing >= 5 then
      raise exception 'Ya enviaste varias consultas por este aviso hoy. Esperá la respuesta del propietario.'
        using errcode = 'check_violation';
    end if;
    if total_today >= 20 then
      raise exception 'Alcanzaste el máximo de consultas diarias. Intentá nuevamente mañana.'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_inquiries() from public, anon, authenticated;

drop trigger if exists inquiries_rate_limit on public.inquiries;
create trigger inquiries_rate_limit
  before insert on public.inquiries
  for each row execute function public.limit_inquiries();

-- anon no puede leer license_leads, por eso esta funcion es SECURITY DEFINER.
create or replace function public.limit_license_leads()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- En una funcion SECURITY DEFINER current_user es el dueno de la funcion, no quien
  -- llama: el rol de la solicitud se lee del parametro de sesion "role".
  if current_setting('role', true) in ('anon', 'authenticated') then
    if (select count(*) from public.license_leads
        where lower(email) = lower(new.email) and created_at > now() - interval '24 hours') >= 3 then
      raise exception 'Ya recibimos tus consultas. Te responderemos a la brevedad.'
        using errcode = 'check_violation';
    end if;
    if (select count(*) from public.license_leads
        where created_at > now() - interval '1 hour') >= 100 then
      raise exception 'Recibimos muchas consultas en este momento. Intentá nuevamente en unos minutos.'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_license_leads() from public, anon, authenticated;

drop trigger if exists license_leads_rate_limit on public.license_leads;
create trigger license_leads_rate_limit
  before insert on public.license_leads
  for each row execute function public.limit_license_leads();

alter table public.listings drop constraint if exists listings_bedrooms_max;
alter table public.listings add constraint listings_bedrooms_max check (bedrooms <= 50) not valid;
alter table public.listings drop constraint if exists listings_bathrooms_max;
alter table public.listings add constraint listings_bathrooms_max check (bathrooms <= 50) not valid;
alter table public.listings drop constraint if exists listings_area_max;
alter table public.listings add constraint listings_area_max check (area <= 10000000) not valid;

-- Si no hay datos que las incumplan, validarlas:
alter table public.listings validate constraint listings_bedrooms_max;
alter table public.listings validate constraint listings_bathrooms_max;
alter table public.listings validate constraint listings_area_max;

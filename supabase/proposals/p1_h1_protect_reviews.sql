-- PROPUESTA H1 (NO es una migracion; no se ejecuta sola). Opcion recomendada: A.
--
-- Problema: reviews -> inquiries -> listings usan ON DELETE CASCADE. Un dueno que
-- borra un aviso borra tambien sus consultas y las resenas ligadas a ellas,
-- incluidas las negativas.
--
-- Opcion A (recomendada): un dueno solo puede borrar avisos SIN consultas. Si ya
-- recibio consultas debe despublicarlo (published = false). Cambia una politica RLS
-- y agrega una funcion auxiliar; no cambia tablas ni datos. El frontend actual no
-- borra avisos (solo inserta y lee), por lo que no hay impacto visible. El borrado en
-- cascada por eliminacion de la CUENTA (auth.users) sigue funcionando.
--
-- Por que una funcion SECURITY DEFINER: consultar inquiries directamente dentro de la
-- politica de listings produce "infinite recursion detected in policy" (la politica de
-- inquiries consulta listings). Es el mismo patron que current_member_role(). La
-- funcion solo responde para avisos del propio usuario, asi que no revela nada a otros.

create or replace function public.listing_has_inquiries(p_listing uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.inquiries i
    join public.listings l on l.id = i.listing_id
    where i.listing_id = p_listing
      and l.owner_id = (select auth.uid())
  )
$$;

revoke execute on function public.listing_has_inquiries(uuid) from public, anon;
grant execute on function public.listing_has_inquiries(uuid) to authenticated;

drop policy if exists "Owners delete their own listings" on public.listings;
create policy "Owners delete their own listings"
  on public.listings for delete
  to authenticated
  using (
    owner_id = (select auth.uid())
    and not public.listing_has_inquiries(id)
  );

-- Complemento H1b: reseñas aunque el aviso se despublique.
--
-- Hoy la politica de INSERT de reviews comprueba la relacion cliente-dueno haciendo
-- JOIN con listings bajo RLS: si el dueno despublica el aviso, el cliente deja de
-- verlo y NO puede dejar su resena (el dueno podria evitar resenas negativas
-- despublicando). La funcion decide por la relacion real (consulta + aviso) y solo
-- responde sobre el propio usuario autenticado, por lo que no revela datos ajenos.

create or replace function public.can_review_counterpart(p_inquiry uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.inquiries i
    join public.listings l on l.id = i.listing_id
    where i.id = p_inquiry
      and (
        (i.tenant_id = (select auth.uid()) and l.owner_id = p_target)
        or (l.owner_id = (select auth.uid()) and i.tenant_id = p_target)
      )
  )
$$;

revoke execute on function public.can_review_counterpart(uuid, uuid) from public, anon;
grant execute on function public.can_review_counterpart(uuid, uuid) to authenticated;

drop policy if exists "Inquiry participants can review each other" on public.reviews;
create policy "Inquiry participants can review each other"
  on public.reviews for insert
  to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and reviewer_id <> target_id
    and public.can_review_counterpart(inquiry_id, target_id)
  );

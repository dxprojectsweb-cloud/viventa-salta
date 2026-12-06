alter table public.listings
  drop constraint if exists listings_operation_check;

drop policy if exists "Owners create their own listings" on public.listings;
create policy "Owners create their own listings"
  on public.listings for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and public.current_member_role() = 'owner'
  );

drop policy if exists "Owners update their own listings" on public.listings;
create policy "Owners update their own listings"
  on public.listings for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

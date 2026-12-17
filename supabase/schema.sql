create extension if not exists "pgcrypto";

create type public.member_role as enum ('owner', 'client');
create type public.property_operation as enum ('sale', 'rent');
create type public.license_model as enum ('use', 'white_label', 'api', 'custom');
create type public.lead_status as enum ('new', 'contacted', 'closed');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  role public.member_role not null,
  created_at timestamptz not null default now()
);

create table public.profile_contacts (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  public_email text,
  phone text
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 100),
  description text not null check (char_length(description) between 10 and 2000),
  operation public.property_operation not null,
  property_type text not null check (property_type in ('Casa', 'Departamento', 'PH', 'Terreno', 'Casa eventual', 'Salón de eventos')),
  price numeric(14, 2) not null check (price > 0),
  currency text not null check (currency in ('ARS', 'USD')),
  bedrooms integer not null default 0 check (bedrooms >= 0),
  bathrooms integer not null default 1 check (bathrooms >= 0),
  area numeric(10, 2) not null check (area > 0),
  address text not null check (char_length(address) between 3 and 200),
  neighborhood text not null check (char_length(neighborhood) between 2 and 100),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  image_url text not null check (image_url ~ '^https://'),
  floor_plan_url text check (floor_plan_url is null or floor_plan_url ~ '^https://'),
  model_3d_url text check (model_3d_url is null or model_3d_url ~ '^https://'),
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  tenant_id uuid not null references public.profiles (id) on delete cascade,
  message text not null check (char_length(message) between 5 and 2000),
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  score smallint not null check (score between 1 and 5),
  comment text not null check (char_length(comment) between 5 and 1000),
  created_at timestamptz not null default now(),
  constraint review_not_self check (reviewer_id <> target_id),
  constraint one_review_per_member_and_inquiry unique (inquiry_id, reviewer_id),
  constraint one_review_per_member_pair unique (reviewer_id, target_id)
);

create table public.license_leads (
  id uuid primary key default gen_random_uuid(),
  company text not null check (char_length(company) between 2 and 120),
  contact_name text not null check (char_length(contact_name) between 2 and 100),
  email text not null check (char_length(email) between 5 and 200 and position('@' in email) > 1),
  phone text check (phone is null or char_length(phone) between 5 and 40),
  license_model public.license_model not null,
  message text not null check (char_length(message) between 10 and 2000),
  status public.lead_status not null default 'new',
  created_at timestamptz not null default now()
);

create index listings_published_created_idx on public.listings (published, created_at desc);
create index listings_owner_idx on public.listings (owner_id);
create index inquiries_tenant_idx on public.inquiries (tenant_id);
create index reviews_target_idx on public.reviews (target_id);
create index license_leads_created_idx on public.license_leads (created_at desc);

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Nuevo usuario'),
    (new.raw_user_meta_data ->> 'role')::public.member_role
  );
  insert into public.profile_contacts (profile_id, public_email, phone)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'public_email', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.listings enable row level security;
alter table public.inquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.license_leads enable row level security;

-- Devuelve el rol del usuario autenticado sin pasar por las politicas RLS de
-- profiles. Las politicas de insercion de listings e inquiries consultaban
-- profiles directamente, y la politica de lectura de profiles consulta
-- listings e inquiries: eso genera "infinite recursion detected in policy".
create function public.current_member_role()
returns public.member_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

revoke execute on function public.current_member_role() from public, anon;
grant execute on function public.current_member_role() to authenticated;

create policy "Profiles are publicly readable"
  on public.profiles for select
  to anon, authenticated
  using (
    id = (select auth.uid())
    or (
      role = 'owner'
      and exists (
        select 1 from public.listings l
        where l.owner_id = profiles.id and l.published
      )
    )
    or exists (
      select 1
      from public.inquiries i
      join public.listings l on l.id = i.listing_id
      where i.tenant_id = profiles.id and l.owner_id = (select auth.uid())
    )
  );

create policy "Members can read their own contact"
  on public.profile_contacts for select
  to authenticated
  using (profile_id = (select auth.uid()));

create policy "Contacts for published listings are public"
  on public.profile_contacts for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.owner_id = profile_contacts.profile_id and l.published
    )
  );

create policy "Members update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "Members update their own contact"
  on public.profile_contacts for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

revoke update on public.profile_contacts from authenticated;
grant update (public_email, phone) on public.profile_contacts to authenticated;

create policy "Published listings are public"
  on public.listings for select
  to anon, authenticated
  using (published or owner_id = (select auth.uid()));

create policy "Owners create their own listings"
  on public.listings for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and public.current_member_role() = 'owner'
  );

create policy "Owners update their own listings"
  on public.listings for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners delete their own listings"
  on public.listings for delete
  to authenticated
  using (owner_id = (select auth.uid()));

create policy "Clients create inquiries"
  on public.inquiries for insert
  to authenticated
  with check (
    tenant_id = (select auth.uid())
    and public.current_member_role() = 'client'
    and exists (
      select 1 from public.listings l
      where l.id = listing_id and l.published
    )
  );

create policy "Inquiry participants can read inquiries"
  on public.inquiries for select
  to authenticated
  using (
    tenant_id = (select auth.uid())
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = (select auth.uid())
    )
  );

create policy "Reviews are publicly readable"
  on public.reviews for select
  to anon, authenticated
  using (true);

create policy "Inquiry participants can review each other"
  on public.reviews for insert
  to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and reviewer_id <> target_id
    and exists (
      select 1
      from public.inquiries i
      join public.listings l on l.id = i.listing_id
      where i.id = inquiry_id
        and (
          (i.tenant_id = (select auth.uid()) and l.owner_id = target_id)
          or (l.owner_id = (select auth.uid()) and i.tenant_id = target_id)
        )
    )
  );

create policy "Anyone can send a license inquiry"
  on public.license_leads for insert
  to anon, authenticated
  with check (status = 'new');

revoke all on public.license_leads from anon, authenticated;
grant insert (company, contact_name, email, phone, license_model, message)
  on public.license_leads to anon, authenticated;

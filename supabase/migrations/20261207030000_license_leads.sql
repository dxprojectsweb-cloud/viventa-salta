-- Consultas comerciales de la página /licencias.
-- Cualquier persona puede enviar una consulta (insert), pero nadie puede leerlas
-- desde la API pública: se revisan desde el panel de Supabase con credenciales
-- de administrador.

do $$ begin
  create type public.license_model as enum ('use', 'white_label', 'api', 'custom');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.lead_status as enum ('new', 'contacted', 'closed');
exception when duplicate_object then null;
end $$;

create table if not exists public.license_leads (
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

create index if not exists license_leads_created_idx on public.license_leads (created_at desc);

alter table public.license_leads enable row level security;

drop policy if exists "Anyone can send a license inquiry" on public.license_leads;
create policy "Anyone can send a license inquiry"
  on public.license_leads for insert
  to anon, authenticated
  with check (status = 'new');

revoke all on public.license_leads from anon, authenticated;
grant insert (company, contact_name, email, phone, license_model, message)
  on public.license_leads to anon, authenticated;

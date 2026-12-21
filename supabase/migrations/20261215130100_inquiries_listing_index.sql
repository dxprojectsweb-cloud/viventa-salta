-- Indice para la clave foranea inquiries.listing_id (aviso de Performance
-- Advisors: unindexed_foreign_keys). Acelera las politicas RLS y las consultas
-- que buscan las consultas de un aviso. Solo agrega un indice; no cambia datos.

create index if not exists inquiries_listing_idx on public.inquiries (listing_id);

-- Extend the supported listing types without touching any other CHECK constraints or data.
ALTER TABLE public.listings
  DROP CONSTRAINT IF EXISTS listings_property_type_check;

ALTER TABLE public.listings
  ADD CONSTRAINT listings_property_type_check
  CHECK (
    property_type IN (
      'Casa',
      'Departamento',
      'PH',
      'Terreno',
      'Casa eventual',
      'Salón de eventos'
    )
  );

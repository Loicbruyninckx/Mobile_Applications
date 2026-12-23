-- Story_005, ADR003: een optionele locatie bij een rating met foto.
-- Dit script is herhaalbaar. Alles gebeurt in één transactie: bij een fout verandert er niets.
-- Geen nieuwe leesregels: de bestaande RLS op ratings beschermt ook deze kolommen (BR-16).
begin;

alter table public.ratings
  add column if not exists latitude       double precision,
  add column if not exists longitude      double precision,
  add column if not exists location_label text;

alter table public.ratings
  drop constraint if exists ratings_latitude_valid,
  drop constraint if exists ratings_longitude_valid,
  drop constraint if exists ratings_location_complete,
  drop constraint if exists ratings_location_label_valid,
  drop constraint if exists ratings_location_needs_photo;

-- Een check met een lege waarde keurt goed. Zo blijven ratings zonder locatie geldig.
alter table public.ratings
  add constraint ratings_latitude_valid
    check (latitude between -90 and 90),
  add constraint ratings_longitude_valid
    check (longitude between -180 and 180),
  -- Samen ingevuld of samen leeg.
  add constraint ratings_location_complete
    check ((latitude is null) = (longitude is null)),
  -- Hoogstens 120 tekens, en alleen samen met coördinaten.
  add constraint ratings_location_label_valid
    check (location_label is null or (char_length(location_label) <= 120 and latitude is not null)),
  -- Zonder foto geen locatie (BR-14).
  add constraint ratings_location_needs_photo
    check (latitude is null or photo_url is not null);

commit;

-- Laat de API van Supabase de nieuwe kolommen meteen kennen.
notify pgrst, 'reload schema';

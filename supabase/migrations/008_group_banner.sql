-- Story_017, ADR006: een groep heeft een banner. Alleen de maker beheert hem, alleen de leden zien hem.
-- Dit script is herhaalbaar. Alles gebeurt in één transactie: bij een fout verandert er niets.
-- Nummer 007 bestaat al op een andere branch. De profielfoto (Story_016) heeft geen databasewijziging nodig:
-- 001 laat je alleen je eigen profiel wijzigen, en 002 regelt al wie een avatar mag lezen.
begin;

-- 1. Lezen: je bent nu lid van een groep die de foto als banner gebruikt, en de map is van de maker (BR-65, BR-66).
--    Meerdere select-policies tellen als "of". De maker leest zijn eigen map al via 002.
--    Schrijf altijd `objects.name` voluit: `groups` heeft zelf een kolom `name`. Een los `name` vergelijkt dan met de
--    naam van de groep, en die kiest de maker zelf. Zo zou hij vreemde foto's kunnen openzetten.
drop policy if exists "photos_select_group_banner" on storage.objects;

create policy "photos_select_group_banner" on storage.objects
  for select to authenticated
  using (
    objects.bucket_id = 'photos'
    and exists (
      select 1
      from public.groups
      where groups.photo_url = objects.name
        and groups.created_by::text = (storage.foldername(objects.name))[1]
        and public.is_group_member(groups.id)
    )
  );

-- 2. Schrijven: de regel "groups_update_creator" uit 001 beperkt elke wijziging van een groep, dus ook die van
--    photo_url, tot de maker (using én with check: created_by = auth.uid()). Hij verandert hier niet (BR-64).
--    Deze check bewaakt daarbovenop wélk pad de maker invult: leeg, of `<maker>/<uuid>.jpg` (BR-66).
--    "not valid" slaat de bestaande rijen over, zodat een oude foute waarde de migratie niet doet falen.
--    Elke nieuwe of gewijzigde rij wordt wel gecontroleerd.
alter table public.groups
  drop constraint if exists groups_photo_url_in_creator_folder;

alter table public.groups
  add constraint groups_photo_url_in_creator_folder
  check (
    photo_url is null
    or photo_url = ''
    or photo_url ~ ('^' || created_by::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$')
  ) not valid;

-- 3. Nieuwe maker: de banner wordt leeg, want het bestand stond in de map van de vorige maker (BR-67).
--    Een before-trigger loopt vóór de check. Daarom blokkeert ook een oude foute waarde de overdracht niet, en
--    blijft delete_own_account() uit 004 en 005 ongewijzigd.
create or replace function public.clear_banner_of_previous_creator()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.photo_url := null;
  return new;
end;
$$;

revoke execute on function public.clear_banner_of_previous_creator() from public, anon, authenticated;

drop trigger if exists on_group_creator_changed on public.groups;

create trigger on_group_creator_changed
  before update on public.groups
  for each row
  when (old.created_by is distinct from new.created_by)
  execute function public.clear_banner_of_previous_creator();

commit;

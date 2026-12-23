-- Story_003, ADR002: een foto is alleen zichtbaar voor wie de rating of het profiel mag zien.
-- Dit script is herhaalbaar. Alles gebeurt in één transactie: bij een fout blijft de oude regel staan.
begin;

drop policy if exists "photos_select_authenticated" on storage.objects;
drop policy if exists "photos_select_own_folder" on storage.objects;
drop policy if exists "photos_select_visible_rating" on storage.objects;
drop policy if exists "photos_select_visible_avatar" on storage.objects;

-- Meerdere select-policies tellen als "of": één die klopt, volstaat.

-- 1. De foto staat in je eigen map.
create policy "photos_select_own_folder" on storage.objects
  for select to authenticated
  using (
    objects.bucket_id = 'photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
  );

-- 2. Een rating die jij mag zien, gebruikt de foto, en de map is van de eigenaar van die rating.
--    De RLS op ratings geldt ook in deze subquery en bepaalt welke ratings jij mag zien.
--    Zonder de controle op de map kan iemand een vreemd fotopad in zijn eigen rating zetten en die foto lezen.
create policy "photos_select_visible_rating" on storage.objects
  for select to authenticated
  using (
    objects.bucket_id = 'photos'
    and exists (
      select 1
      from public.ratings
      where ratings.photo_url = objects.name
        and ratings.user_id::text = (storage.foldername(objects.name))[1]
    )
  );

-- 3. Een profiel dat jij mag zien, gebruikt de foto als avatar, en de map is van dat profiel.
--    De RLS op profiles bepaalt welke profielen jij mag zien.
create policy "photos_select_visible_avatar" on storage.objects
  for select to authenticated
  using (
    objects.bucket_id = 'photos'
    and exists (
      select 1
      from public.profiles
      where profiles.avatar_url = objects.name
        and profiles.id::text = (storage.foldername(objects.name))[1]
    )
  );

commit;

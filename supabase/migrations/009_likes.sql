-- Story_025, BR-83 tot BR-86: je geeft een rating een like en haalt hem weer weg.
-- Dit script is herhaalbaar. Alles gebeurt in één transactie: bij een fout verandert er niets.
-- Bestaande likes blijven staan als je het opnieuw uitvoert. Zonder dit script werkt de app, maar dan zonder hartjes.
begin;

-- 1. Eén rij per persoon en per rating: `unique` weigert een dubbele like (BR-83).
--    Maak van (rating_id, user_id) nooit de primaire sleutel. De API ziet de tabel dan als een koppeltabel tussen ratings
--    en profiles, en weigert elke vraag naar ratings met `author:profiles(...)` als dubbelzinnig (PGRST201).
--    De feed valt dan overal weg, ook in de PWA die live staat.
--    Verdwijnt de rating of het profiel, dan verdwijnen de likes mee (BR-85). delete_own_account() uit 005 blijft dus gelijk.
create table if not exists public.rating_likes (
  id          uuid primary key default gen_random_uuid(),
  rating_id   uuid not null references public.ratings (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (rating_id, user_id)
);

-- De index achter `unique` begint met rating_id. Deze index helpt bij het wissen van een account.
create index if not exists rating_likes_user_idx on public.rating_likes (user_id);

-- 2. Rechten: Supabase geeft een nieuwe tabel standaard alle rechten, ook `truncate`, en daar geldt RLS niet voor.
--    Daarom eerst alles weg, en dan alleen wat de app nodig heeft. Een like wijzigen kan niet.
revoke all on table public.rating_likes from public, anon, authenticated;
grant select, insert, delete on table public.rating_likes to authenticated;

alter table public.rating_likes enable row level security;

-- 3. De RLS op ratings geldt ook in deze subquery en bepaalt welke ratings jij mag zien (BR-84).
--    Je ziet dus alle likes van een rating die je mag zien, ook van iemand buiten je groepen. Zijn naam lees je niet:
--    dat regelt de RLS op profiles uit 001 (BR-86).
drop policy if exists "rating_likes_select_visible_rating" on public.rating_likes;
drop policy if exists "rating_likes_insert_own_on_visible_rating" on public.rating_likes;
drop policy if exists "rating_likes_delete_own_on_visible_rating" on public.rating_likes;

create policy "rating_likes_select_visible_rating" on public.rating_likes
  for select to authenticated
  using (exists (select 1 from public.ratings where ratings.id = rating_likes.rating_id));

create policy "rating_likes_insert_own_on_visible_rating" on public.rating_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.ratings where ratings.id = rating_likes.rating_id)
  );

create policy "rating_likes_delete_own_on_visible_rating" on public.rating_likes
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.ratings where ratings.id = rating_likes.rating_id)
  );

commit;

-- Laat de API van Supabase de nieuwe tabel meteen kennen.
notify pgrst, 'reload schema';

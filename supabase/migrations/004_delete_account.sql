-- Story_009, ADR005: een gebruiker verwijdert zijn eigen account, zonder dat zijn groepen verdwijnen voor de anderen.
-- Dit script is herhaalbaar. Het maakt alleen een functie en verwijdert zelf niets.
-- Foto's staan hier niet in: de app verwijdert die eerst via de Storage API.
begin;

create or replace function public.delete_own_account()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Niet ingelogd' using errcode = '42501';
  end if;

  -- Zet mijn groepen vast. Wie op dit moment wil joinen, wacht tot we klaar zijn.
  -- Zonder dit kan een groep met een gloednieuw lid toch verdwijnen.
  perform 1
  from public.groups
  where created_by = current_user_id
  order by id
  for update;

  -- Het lid dat er het langst in zit, wordt maker (BR-33). Bij gelijke datum beslist user_id.
  -- Een groep zonder ander lid verandert niet en verdwijnt hieronder mee (BR-34).
  update public.groups
  set created_by = heir.user_id
  from (
    select distinct on (members.group_id) members.group_id, members.user_id
    from public.group_members as members
    where members.user_id <> current_user_id
    order by members.group_id, members.joined_at, members.user_id
  ) as heir
  where groups.id = heir.group_id
    and groups.created_by = current_user_id;

  -- Profiel, ratings, lidmaatschappen en groepen zonder ander lid volgen via cascade (BR-32).
  -- Bieren en cafés blijven, zonder verwijzing naar mij (BR-35).
  -- Is de rij al weg na een verloren antwoord, dan is dat geen fout: opnieuw proberen is veilig.
  delete from auth.users where id = current_user_id;
end;
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

commit;

-- Laat de API van Supabase de nieuwe functie meteen kennen.
notify pgrst, 'reload schema';

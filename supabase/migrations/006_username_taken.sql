-- Story_008, BR-28: nagaan of een gebruikersnaam bezet is, ook zonder login.
-- De app gebruikt dit na een mislukte registratie, om de juiste melding te tonen.
-- Dit script is herhaalbaar. Het maakt alleen een functie en wijzigt geen gegevens.
begin;

-- Geeft alleen true of false terug. De toegangsregels op profiles blijven gelijk: zonder login lees je geen profielen.
-- De vergelijking is dezelfde als in de index profiles_username_unique, dus "Loic" en "loic" zijn gelijk.
create or replace function public.is_username_taken(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where lower(username) = lower(candidate)
  );
$$;

revoke execute on function public.is_username_taken(text) from public;
grant execute on function public.is_username_taken(text) to anon, authenticated;

commit;

-- Laat de API van Supabase de nieuwe functie meteen kennen.
notify pgrst, 'reload schema';

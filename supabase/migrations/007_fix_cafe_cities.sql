-- Herstelt 18 cafés die door een fout in seed-cafes-2.sql onder de stad "Антверпен" staan.
-- De stad ontbrak in de bron. De gemeente is bepaald met de coördinaten van elk café.
-- Dit script is herhaalbaar. Geen enkele rating verliest haar café. Staan de foute cafés er niet, dan doet het niets.
begin;

create temporary table juiste_stad (name text, city text) on commit drop;

insert into juiste_stad (name, city) values
  ('''t Forum', 'Antwerpen'),
  ('''t Pleintje', 'Sint-Katelijne-Waver'),
  ('Agua 2.0', 'Antwerpen'),
  ('Aux Portes De La Gaume', 'Etalle'),
  ('Cafe Svelta', 'Beveren-Kruibeke-Zwijndrecht'),
  ('Café Century', 'Tongeren-Borgloon'),
  ('Café De Paris', 'Geraardsbergen'),
  ('Café/Restaurant De Zwaan', 'Zulte'),
  ('Den Arend', 'Willebroek'),
  ('Den Ekster', 'Heuvelland'),
  ('Den Engel', 'Vorselaar'),
  ('Falco', 'Boechout'),
  ('Jupiler Sports Bar', 'Steenokkerzeel'),
  ('La Rose Noire', 'Brussel'),
  ('Le Bar a Vin la Hulpe', 'La Hulpe'),
  ('Le St Martin', 'Villers-la-Ville'),
  ('The Bull', 'Bilzen-Hoeselt'),
  ('Wrangler''s Café', 'Heist-op-den-Berg');

-- 1. Bestaat het café al in de juiste stad, dan verhuizen de ratings eerst naar dat café.
update public.ratings
set cafe_id = goed.id
from public.cafes fout
join juiste_stad on lower(juiste_stad.name) = lower(fout.name)
join public.cafes goed on lower(goed.name) = lower(juiste_stad.name) and lower(goed.city) = lower(juiste_stad.city)
where fout.city = 'Антверпен' and ratings.cafe_id = fout.id;

-- 2. Pas daarna verdwijnt het foute, dubbele café.
delete from public.cafes fout
using juiste_stad, public.cafes goed
where fout.city = 'Антверпен'
  and lower(juiste_stad.name) = lower(fout.name)
  and lower(goed.name) = lower(juiste_stad.name)
  and lower(goed.city) = lower(juiste_stad.city);

-- 3. De andere cafés krijgen hun juiste stad en behouden hun ratings.
update public.cafes
set city = juiste_stad.city
from juiste_stad
where cafes.city = 'Антверпен' and lower(cafes.name) = lower(juiste_stad.name);

commit;

-- Controle: dit moet 0 zijn.
select count(*) as nog_fout from public.cafes where city = 'Антверпен';

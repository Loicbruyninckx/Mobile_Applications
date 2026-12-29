# ADR002: foto's in een private bucket met signed URLs

- **Status:** gekozen door Loïc, 22 december 2026
- **Voor:** R3, BR-07 tot BR-12, AF-04, AF-05, NFR-02

## Context

De private bucket `photos` en de kolom `ratings.photo_url` bestaan al, en `homeService.ts` maakt al signed URLs. De huidige leesregel laat wel elke ingelogde gebruiker alle foto's lezen.

## Beslissing

De bucket blijft privé. De app bewaart in `photo_url` alleen het pad `<user-id>/<uuid>.jpg` en vraagt bij het tonen een signed URL van 1 uur. Migratie `002_photo_privacy.sql` vervangt de leesregel.

## Regels

Een gebruiker mag een foto alleen lezen als een van deze regels klopt:

1. De foto staat in zijn eigen map.
2. Een rating die hij mag zien, verwijst naar de foto, **en** de map is van de eigenaar van die rating.
3. Een profiel dat hij mag zien, gebruikt de foto als avatar, **en** de map is van dat profiel.

De controle op de map is nodig. Anders zet iemand het pad van een vreemde foto in zijn eigen rating en leest hij ze zo toch.

- De regel steunt op de bestaande RLS van `ratings` en `profiles`. Zo staat "wie mag dit zien" op één plaats.
- Elke foto wordt vóór de upload verkleind en opnieuw bewaard als JPEG. Zo verdwijnen verborgen locatiegegevens.
- Geen enkele foto wordt overschreven: elke foto krijgt een nieuwe uuid.
- Kan er geen signed URL gemaakt worden, dan toont de app de rating zonder foto.

## Alternatieven

| Optie | Waarom niet |
| --- | --- |
| Publieke bucket met moeilijke namen | Wie de link heeft, ziet de foto. In strijd met BR-08 |
| Foto in de database bewaren | Maakt elke query zwaar |
| Aparte tabel met fotorechten | Dubbele regels naast `rating_shares` |

## Gevolgen

- **Een signed URL werkt voor iedereen die hem heeft, tot hij na 1 uur vervalt.** Ook iemand die net uit de groep ging, kan hem zolang nog openen. Dat aanvaarden we.
- Wie later lid wordt van een groep, ziet ook oudere foto's die met die groep gedeeld zijn. Dat geldt nu al voor ratings.

## Aanvulling op 29 december 2026

- Er is een vierde leesregel bij gekomen, voor de banner van een groep: `008_group_banner.sql` (ADR006).
- Signed URLs maakt nu `photoService.ts`, niet meer `homeService.ts`.
- Een foto wordt op Android verkleind met `expo-image-manipulator` en op web met een canvas (`photoJpeg.web.ts`). Dat pakket botst in de webbundel met `expo-network` (T4). Het resultaat is op beide een JPEG van hoogstens 1280 breed.

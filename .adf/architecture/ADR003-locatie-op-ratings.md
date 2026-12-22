# ADR003: locatie als kolommen op ratings

- **Status:** gekozen door Loïc, 22 december 2026
- **Voor:** R4, BR-13 tot BR-17, AF-06, AF-07

## Context

Een rating met foto kan één locatie hebben. Alleen wie de rating mag zien, mag de locatie zien.

## Beslissing

Migratie `003_rating_location.sql` voegt drie optionele kolommen toe aan `ratings`: `latitude`, `longitude` en `location_label` (maximaal 120 tekens). De bestaande RLS op `ratings` beschermt ze, dus er komen geen nieuwe leesregels.

## Regels

De database controleert:

- `latitude` ligt tussen -90 en 90, `longitude` tussen -180 en 180.
- `latitude` en `longitude` zijn samen ingevuld of samen leeg.
- Een plaatsnaam kan alleen samen met coördinaten.
- Een locatie kan alleen bij een rating met een foto (BR-14).

De twee laatste checks staan niet in de opdracht van taak 4. Ze zijn hier toegevoegd om BR-14 ook in de database af te dwingen. Bestaande ratings voldoen eraan, want ze hebben geen locatie.

In de app:

- De locatie wordt één keer per foto opgehaald, met een time-out en gemiddelde nauwkeurigheid.
- Komt de locatie pas binnen nadat de foto verwijderd of vervangen is, dan negeert de app ze.
- In TypeScript zijn het optionele velden, geen `null`.

## Alternatieven

| Optie | Waarom niet |
| --- | --- |
| Aparte tabel `locations` | Extra join en extra RLS voor hoogstens één locatie per rating |
| PostGIS | Nodig om op afstand te zoeken, en dat staat niet in de scope |
| Locatie in het fotobestand laten | Onzichtbaar voor de gebruiker en in strijd met BR-12 |
| Locatie op `cafes` | Is van iedereen, niet van één rating |

## Gevolgen

- De nieuwe code vraagt deze kolommen op bij elke rating. **Zonder migratie 003 laden de feed en Mijn ratings niet.** Voer 003 dus eerst uit.
- De exacte coördinaten zijn zichtbaar voor de gekozen groepen. De app zegt dat vooraf.

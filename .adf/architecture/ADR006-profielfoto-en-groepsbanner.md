# ADR006: profielfoto en groepsbanner

- **Status:** gekozen op 28 december 2026, binnen de opdracht van Loïc
- **Voor:** Story_016, Story_017

## Context

- De private bucket `photos`, `profiles.avatar_url` en `groups.photo_url` bestaan al. ADR002 laat een avatar al lezen door wie het profiel mag zien.
- Een banner heeft nog geen leesregel. De regel `groups_update_creator` uit 001 laat alleen de maker de groep wijzigen, maar controleert niet welk pad hij invult.
- Bij het verwijderen van een account wist de app alle foto's in de map van de gebruiker (ADR005). Een groep met andere leden krijgt dan een nieuwe maker.

## Beslissing

- `avatar_url` en `groups.photo_url` bevatten een pad, `<user-id>/<uuid>.jpg`, nooit een URL. Tonen gebeurt met een signed URL van 1 uur.
- De banner staat in de map van de maker. Zo verdwijnt het bestand vanzelf mee met zijn account.
- "Geen foto" bewaart de app als lege tekst, want de schoolregels verbieden `null`. De app en de database behandelen lege tekst en `null` gelijk.
- Eén migratie: `008_group_banner.sql`. Nummer 007 bestaat al op `opdracht-2-native`. De profielfoto heeft geen databasewijziging nodig.

## Regels in de database

1. **Lezen:** je leest een banner alleen als je nu lid bent van een groep die ernaar verwijst, **en** de map is van de maker van die groep. De eigenaar van een bestand leest zijn eigen map altijd (ADR002).
2. **Schrijven:** alleen de maker, met de bestaande regel `groups_update_creator`. Een check op `groups` laat alleen lege tekst, `null` of een pad in de map van de maker toe. Anders kan een maker een vreemde foto aan zijn groep hangen.
3. **Nieuwe maker:** een trigger maakt `photo_url` leeg zodra `created_by` verandert. Zo blijft de functie uit 005 ongewijzigd, en mag 004 of 005 opnieuw uitgevoerd worden zonder deze regel te verliezen.

## Volgorde bij vervangen

1. De nieuwe foto uploaden.
2. Het huidige pad lezen en het nieuwe pad bewaren. Geen gewijzigde rij is een fout, want de database weigert zonder fout.
3. Pas daarna de oude foto verwijderen. Mislukt dat, dan blijft een los bestand achter dat alleen de eigenaar leest (AF-05).

Mislukt stap 2, dan hangt het af van het antwoord:

- **De server weigert:** de nieuwe foto staat er zeker niet. De app verwijdert ze.
- **Geen antwoord** (netwerk weg of afgebroken): de app leest het pad opnieuw. Staat de nieuwe foto er, dan is het gelukt. Anders volgt een fout, maar blijft het nieuwe bestand staan. De database kan de wijziging nog later verwerken, en een los bestand is beter dan een kapotte foto (review N67).

Elke aanvraag van een fotowijziging heeft een tijdslimiet: 60 seconden voor de upload, 30 seconden voor de rest (review N63). Zo houdt een hangende upload het verwijderen van een account niet tegen.

Verwijderen: eerst het pad leegmaken, dan het bestand verwijderen.

## Alternatieven

| Optie | Waarom niet |
| --- | --- |
| Banner in een map per groep | Vraagt extra schrijfregels, en `deleteAllMyPhotos` ruimt hem niet op |
| `delete_own_account()` vervangen | Een derde kopie van dezelfde functie, die verloren gaat als 005 opnieuw uitgevoerd wordt |
| Nieuwe maker neemt de banner over | Het bestand is dan al verwijderd en staat in de map van iemand anders |

## Gevolgen

- Voer 008 uit vóór deze code gestart of gepubliceerd wordt. Zonder 008 ziet alleen de maker zijn banner.
- Een link die al gemaakt is, werkt nog hoogstens 1 uur, ook voor wie net uit de groep ging (ADR002).
- De oude PWA blijft werken: ze gebruikt deze kolommen niet om te schrijven.

## Aanvulling op 29 december 2026

- `008_group_banner.sql` is uitgevoerd in Supabase, gezien op 29 december 2026.
- Sinds Story_028 wijzigt de maker de banner met een potlood in de banner. De regels hierboven zijn niet gewijzigd.

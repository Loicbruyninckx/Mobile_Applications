# ADR004: QR-code met BIERAPP:<code>

- **Status:** gekozen door Loïc, 22 december 2026
- **Voor:** R5, BR-18 tot BR-22, AF-08 tot AF-10

## Context

Elke groep heeft al een code van 6 tekens, en `joinGroupByCode` regelt het joinen. `normalizeInviteCode` verwijdert vreemde tekens en knipt af op 6. Die functie zou dus ook van een willekeurige QR-code een groepscode maken.

## Beslissing

De QR-code bevat de tekst `BIERAPP:<code>`, bijvoorbeeld `BIERAPP:ABC234`. De scanner aanvaardt alleen tekst die volledig past bij `^BIERAPP:([A-Z0-9]{6})$`.

## Regels

- Controleer de tekst **vóór** `normalizeInviteCode`, in een losse functie in `groupService.ts`.
- Verwerk één scan tegelijk. De camera meldt dezelfde code meerdere keren per seconde.
- Toon de code en vraag bevestiging. Gebruik daarna de bestaande `joinGroupByCode`, zonder tweede manier om te joinen.
- Bij een vreemde QR-code of een geweigerde camera blijft de code intypen mogelijk.

## Alternatieven

| Optie | Waarom niet |
| --- | --- |
| Alleen de 6 tekens | Niet te onderscheiden van andere QR-codes |
| Deep link `bierapp://join/...` | Vraagt extra afhandeling als de app dicht is of niemand ingelogd is |
| Weblink | Vraagt een extra pagina en koppeling met Android |

## Gevolgen

- De gewone camera-app van de gsm kan niets met deze code. Scannen moet in Bierapp.
- Een foto van de QR-code geeft evenveel toegang als de code zelf, en die vervalt niet. Dat is bestaand gedrag.

## Aanvulling op 29 december 2026

- Sinds Story_028 klapt de QR-code op het groepsscherm pas open met de knop "Toevoegen". De inhoud van de code is niet gewijzigd.

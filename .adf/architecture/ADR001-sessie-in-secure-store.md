# ADR001: sessie in stukken in expo-secure-store

- **Status:** gekozen door Loïc, 22 december 2026
- **Voor:** R1, BR-01 tot BR-03, AF-01

## Context

`supabaseClient.ts` geeft geen `storage` mee. Op Android staat de sessie daardoor alleen in het geheugen. Een sessie bevat twee tokens en gebruikersgegevens en kan groter zijn dan 2048 bytes. Die limiet per waarde houden we aan als veilige grens: recente Expo-documentatie noemt ze geen harde limiet meer, maar grote waarden kunnen nog altijd falen.

## Beslissing

Een opslagadapter in `src/services` bewaart de sessie op Android in stukken van maximaal 600 tekens, plus het aantal stukken. Een teken is hoogstens 3 bytes, dus een stuk blijft onder 1800 bytes. Op web blijft localStorage.

## Regels

- **Schrijven:** verwijder eerst het aantal, schrijf dan de stukken en schrijf het aantal als laatste. Wordt de app onderbroken, dan ontbreekt het aantal en leest de app nooit een mix van oud en nieuw.
- **Lezen:** ontbreekt het aantal of een stuk, geef dan niets terug. De gebruiker ziet het loginscherm.
- **Opruimen:** verwijder ook stukken die overblijven van een langere, oude sessie.
- **Emoji's:** knip geen teken dat uit twee delen bestaat middendoor. Een gebruikersnaam met een emoji zit mee in de sessie.
- **Sleutels:** alleen letters, cijfers, `.`, `-` en `_`.
- **Token vernieuwen:** alleen terwijl de app open is, via `AppState`.
- Supabase verplicht `null` in dit type. Dat mag alleen in de adapter, met de reden in commentaar.

## Alternatieven

| Optie | Waarom niet |
| --- | --- |
| AsyncStorage | Niet versleuteld en niet toegelaten door de cursus |
| Sleutel in SecureStore, versleutelde sessie in AsyncStorage | Meer code en extra pakketten |
| Alles als één waarde in SecureStore | Kan falen bij een grote sessie |

## Gevolgen

- De gebruiker blijft ingelogd na een herstart.
- Een schrijfactie bestaat uit meerdere stappen. In het slechtste geval moet de gebruiker opnieuw inloggen.
- Na het verwijderen van de app is de sessie weg.

## Aanvulling op 29 december 2026

- Ook de weergave en de taal staan op Android in SecureStore, elk als één korte waarde (`displayService.ts`, `languageService.ts`). Dat gaat niet via deze adapter. Uitloggen wist ze niet.
- Naam en "uitleg gezien" bij de login worden bewaard zonder `supabase.auth.updateUser`, want dat kan de sessie van een ander account overschrijven (review N75, `userMetadata.ts`).

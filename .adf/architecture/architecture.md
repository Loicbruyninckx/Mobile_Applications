# Architectuur: bierapp-native

- **Datum:** 22 december 2026
- **Status:** goedgekeurd door Loïc op 22 december 2026
- **Basis:** `.adf/project-context.md`, `.adf/work-items/bierapp-native/analysis.md` en de code op `opdracht-2-native`

## 1. Uitgangspunt

We breiden de bestaande app uit, zonder nieuwe lagen en zonder eigen server. De Android-app en de PWA komen uit dezelfde code en praten rechtstreeks met één Supabase-project. De regels voor wie wat mag zien, staan in de database.

De stack ligt vast door school: Expo SDK 52, Supabase en Zustand. We upgraden niets. Er is daarom geen vergelijking met andere stacks.

Diagram: `c4-container.drawio`

## 2. Beslissingen

| ADR | Beslissing | Voor |
| --- | --- | --- |
| [ADR001](ADR001-sessie-in-secure-store.md) | De sessie staat op Android in stukken in expo-secure-store | R1 |
| [ADR002](ADR002-fotos-private-bucket.md) | Foto's staan in een private bucket en worden getoond met signed URLs | R3 |
| [ADR003](ADR003-locatie-op-ratings.md) | De locatie staat in kolommen op `ratings` | R4 |
| [ADR004](ADR004-qr-inhoud.md) | De QR-code bevat `BIERAPP:<code>` | R5 |
| [ADR005](ADR005-account-verwijderen.md) | Een account verwijderen gaat via de Storage API en daarna een databasefunctie | R8 |
| [ADR006](ADR006-profielfoto-en-groepsbanner.md) | Profielfoto en groepsbanner staan in de map van de eigenaar. De database bewaakt wie de banner ziet en beheert | Story_016, Story_017 |

## 3. Grenzen

| Plaats | Wat hoort er | Wat hoort er niet |
| --- | --- | --- |
| `app/` | Schermen, navigatie en de state van een formulier | Supabase-calls, rechtstreekse calls naar camera, foto's, locatie of opslag |
| `src/components/` | Herbruikbare UI, opgebouwd uit `primitives/` | Data ophalen |
| `src/services/` | Alle API-calls en toestelfuncties, ook toestemming vragen. Fouten worden een `Error` met Nederlandse tekst | UI en navigatie |
| `src/state/` | Alleen de login (`useAuthStore`), via `authService` | Formulieren en ratings |
| `src/hooks/` | Herbruikbare React-logica | API-calls |
| `supabase/migrations/` | Alle SQL: tabellen, checks, RLS en functies | Wijzigingen aan `001_init.sql` |

Twee toestelfuncties bestaan alleen als React-code en staan daarom niet in een service:

- `CameraView` is een component en staat in het scanscherm. Toestemming vragen en de QR-tekst controleren gebeurt wel in een service.
- `useNetworkState` is een hook en krijgt een eigen hook in `src/hooks`.

**Verschil tussen Android en web:** kies het platform in de service, niet verspreid over de schermen. Een scherm verbergt alleen een knop die op web niet bestaat (BR-40).

## 4. Impact per requirement

| Req. | Onderdelen | Database |
| --- | --- | --- |
| R1 | Nieuwe opslagadapter in `src/services`, `supabaseClient.ts`, `authService.ts`, `useAuthStore.ts` | Geen |
| R2 | `primitives/Screen.tsx`, centraal en niet per scherm | Geen |
| R3 | Nieuwe `photoService.ts`, `ratingService.addRating`, `toevoegen.tsx`, `mijn-ratings.tsx`. Het maken van signed URLs verhuist van `homeService.ts` naar `photoService.ts` | `002_photo_privacy.sql` |
| R4 | Nieuwe `locationService.ts`, `types/Rating.ts`, `rowParsers.ts`, `FeedCard`, `RatingCard` | `003_rating_location.sql` |
| R5 | `groupService.ts`, `groepen/[id].tsx`, nieuw scanscherm in `app/(app)/groepen/` | Geen |
| R6 | Nieuwe hook, balk in `app/_layout.tsx`, herladen in Home, Mijn ratings en Groepen | Geen |
| R7 | `authService.ts`, `useAuthStore.ts`, `profiel.tsx` | Geen, de policy bestaat al |
| R8 | `authService.ts`, `photoService.ts`, `profiel.tsx` | `004_delete_account.sql`, daarna `005_delete_account_lock.sql` |
| R9 | Nieuw scherm in `app/`, buiten `(app)`, anders is het zonder login niet bereikbaar | Geen |
| Story_016 | `photoService.ts`, `ratingService.ts`, `groupService.ts`, `profiel.tsx`, `Avatar`, `FeedCard`, `MemberRow` | Geen, de leesregel staat in 002 |
| Story_017 | `photoService.ts`, `groupService.ts`, `groepen/`, `GroupBanner`, `GroupCard` | `008_group_banner.sql` |
| Story_025 | Nieuwe `likeService.ts` en `useLikeStore.ts`, `FeedCard`, `details/[id].tsx`, `privacy.tsx`. Likes komen in een aparte vraag, nooit in die naar ratings. Een koppeltabel tussen ratings en profiles krijgt een eigen `id` als sleutel, anders weigert de API `author:profiles(...)` (PGRST201) | `009_likes.sql` |

Het scanscherm hoort in `groepen/`, want die map heeft al een `Stack`. Zo wordt het geen tab.

## 5. Afspraken voor het bouwen

**Rating met foto en locatie posten**

1. Foto verkleinen en uploaden.
2. Bier en café zoeken of toevoegen.
3. De rating opslaan, met het pad van de foto en de locatie.
4. De rating delen met de groepen.

- Mislukt stap 1, dan stopt alles en blijft het formulier staan.
- Mislukt stap 2 of 3, dan verwijdert de app de foto weer.
- Mislukt stap 4, dan blijven de rating en de foto bestaan. Dat is het bestaande gedrag (`RatingShareError`).

**Migraties**

- Volgorde: 002 tot 009. Elk script is herhaalbaar. 007 staat voorlopig alleen op `opdracht-2-native`. 005 vervangt de functie uit 004, zodat verwijderingen van accounts op elkaar wachten (ADR005). Voer je 004 later opnieuw uit, voer dan ook 005 opnieuw uit, anders is die vergrendeling weg.
- Loïc voert een migratie uit **vóór** de code die ze nodig heeft, gestart of gepubliceerd wordt. De live PWA blijft intussen werken met de oude code.
- 002 moet actief zijn vóór iemand een foto kan uploaden.

**Beveiliging, niet onderhandelbaar**

- De app bevat alleen de anon key, nooit de service role key.
- Een controle in de app is er voor het gemak. De echte controle staat in RLS, checks en databasefuncties.
- De sessie staat op Android alleen in SecureStore. Geen AsyncStorage.
- Tokens, foto-URL's en coördinaten komen niet in logs.
- Een functie met `security definer` gebruikt `set search_path = ''`, werkt alleen voor `auth.uid()` en is alleen uitvoerbaar door `authenticated`.
- Toestemming wordt pas gevraagd bij gebruik. Geen microfoon en geen locatie op de achtergrond.

## 6. Risico's

| Risico | Aanpak |
| --- | --- |
| **Offline starten met een verlopen token.** Supabase geeft dan geen sessie terug, hoewel ze nog bewaard is. `getCurrentUser` ziet dat als uitgelogd, en `useAuthStore` luistert alleen naar `SIGNED_OUT`. De gebruiker blijft op het loginscherm, ook als de verbinding terug is | Oplossen bij taak 1: laat `authService` ook een vernieuwde sessie doorgeven, zodat de store de gebruiker herstelt. Zonder internet kan het loginscherm wel nog even verschijnen |
| De verbinding valt weg nadat de rating opgeslagen is, maar vóór het antwoord. De app denkt dat het mislukte en verwijdert de foto. Opnieuw posten geeft een dubbele rating | Aanvaard: kleine kans. Een rating zonder vindbare foto moet gewoon zonder foto tonen |
| Opruimen van een foto mislukt, bijvoorbeeld zonder internet (AF-05) | Aanvaard: alleen de eigenaar kan ze lezen, en ze verdwijnt bij het verwijderen van zijn account |
| Een fout in een migratie raakt de live PWA | Alleen aanvullen, daarna ook de PWA nakijken |
| Geen automatische native tests | Handmatig testen op Android. Losse logica (QR-tekst, opsplitsen van de sessie) als aparte functies, zodat unit tests later kunnen |

## 7. Ontbrekende richtlijnen en open vragen

- Er is geen aparte architectuurrichtlijn van school in deze repo. We toetsen aan de schoolregels in `CLAUDE.md`.
- OQ-01 (regio), OQ-02 (contactadres) en OQ-03 (alleen Android) uit de analyse blijven open. Ze blokkeren de architectuur niet.

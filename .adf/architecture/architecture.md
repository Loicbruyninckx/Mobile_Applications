# Architectuur: bierapp-native

- **Datum:** 22 december 2026, bijgewerkt op 29 december 2026
- **Status:** de versie van 22 december 2026 (R1 tot R9) is goedgekeurd door Loïc
- **Bijgewerkt op 29 december 2026, na de bouw:** hoofdstuk 3 tot 7 zijn vergeleken met de code. Hoofdstuk 4.2, 5.2 en ADR007 zijn achteraf geschreven. Deze versie is niet apart goedgekeurd. De eerdere tekst staat in de git-geschiedenis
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
| [ADR007](ADR007-teksten-en-fouten-in-drie-talen.md) | Alle teksten staan in `src/i18n`, en een fout is een vertaalsleutel. Achteraf genoteerd op 29 december 2026 | Story_015 |

## 3. Grenzen

Bijgewerkt op 29 december 2026.

| Plaats | Wat hoort er | Wat hoort er niet |
| --- | --- | --- |
| `app/` | Schermen, navigatie en de state van een formulier | Supabase-calls, rechtstreekse calls naar camera, foto's, locatie of opslag |
| `src/components/` | Herbruikbare UI, opgebouwd uit `primitives/`. Een component mag een store of hook gebruiken, zoals `LikeButton` en `LikersCard` | Een service rechtstreeks aanroepen |
| `src/services/` | Alle API-calls en toestelfuncties, ook toestemming vragen. Een fout voor de gebruiker is een `AppError` met een vertaalsleutel (ADR007) | UI en navigatie |
| `src/state/` | Gegevens die meer schermen delen, in vijf stores. Een store praat alleen via een service met Supabase | Ratings en feeds. Die staan in het scherm |
| `src/hooks/` | Herbruikbare React-logica, ook laden via een service | Rechtstreekse Supabase-calls |
| `src/i18n/` | De teksten in `nl.json`, `fr.json` en `en.json`, `AppError`, en de notatie van getallen en datums | Teksten in schermen, componenten of services |
| `src/theme/colors.ts` | De kleuren per weergave en de fonts | Losse kleuren elders |
| `supabase/migrations/` | Alle SQL: tabellen, checks, RLS en functies | Wijzigingen aan `001_init.sql` |

**De vijf stores**

| Store | Inhoud | Waarom een store |
| --- | --- | --- |
| `useAuthStore` | Login, gebruiker en eigen profielfoto | Een nieuwe naam of foto klopt meteen overal |
| `useLikeStore` | Likes per rating | De feeds en het detailscherm tonen hetzelfde. Wordt leeg bij een ander account |
| `useRegisterFormStore` | Het ingevulde loginformulier | Blijft staan na het lezen van de privacyverklaring |
| `useRatingToastStore` | De melding na het posten | Gaat van Bier raten naar Home |
| `useProfileCardStore` | Welke kaart Profiel moet openen | Gaat van Instellingen naar Profiel |

Geen enkele store bewaart iets op het toestel. Gebruik nooit `persist` in `useRegisterFormStore`, want daar staat een wachtwoord in. De sessie, de weergave en de taal worden bewaard door services.

Twee toestelfuncties bestaan alleen als React-code en staan daarom niet in een service:

- `CameraView` is een component en staat in het scanscherm. Toestemming vragen (`cameraService.ts`) en de QR-tekst controleren (`groupService.ts`) gebeurt wel in een service.
- `useNetworkState` is een hook en staat in `src/hooks/useNetwork.tsx`.

**Verschil tussen Android en web:** kies het platform in de service, niet verspreid over de schermen. Een scherm verbergt alleen een knop die op web niet bestaat (BR-40), met `canTakePhoto` of `canScanQrCode` uit de service.

## 4. Impact per requirement

### 4.1 R1 tot R9

Het plan van 22 december 2026. Op 29 december 2026 vergeleken met de code en verbeterd bij R6, R7, R8 en R9.

| Req. | Onderdelen | Database |
| --- | --- | --- |
| R1 | Nieuwe opslagadapter `secureSessionStorage.ts`, `supabaseClient.ts`, `authService.ts`, `useAuthStore.ts` | Geen |
| R2 | `primitives/Screen.tsx`, centraal en niet per scherm | Geen |
| R3 | Nieuwe `photoService.ts`, `ratingService.addRating`, `toevoegen.tsx`, `mijn-ratings.tsx`. Het maken van signed URLs verhuist van `homeService.ts` naar `photoService.ts` | `002_photo_privacy.sql` |
| R4 | Nieuwe `locationService.ts`, `types/Rating.ts`, `rowParsers.ts`, `FeedCard`, `RatingCard` | `003_rating_location.sql` |
| R5 | `groupService.ts`, nieuwe `cameraService.ts`, `groepen/[id].tsx`, nieuw scanscherm `groepen/scan.tsx` | Geen |
| R6 | Nieuwe `networkService.ts`, `useNetwork.tsx` en `useLoadOnFocus.ts`, balk in `app/_layout.tsx`. Elk scherm dat gegevens laadt met `useLoadOnFocus`, herlaadt als het internet terug is. Het groepsscherm `groepen/[id].tsx` gebruikt die hook niet en laadt alleen als het in beeld komt (review N20) | Geen |
| R7 | `authService.ts`, `useAuthStore.ts`, `profiel.tsx`. Later ook `userMetadata.ts` (5.2) | Geen voor het wijzigen. `006_username_taken.sql` voor de juiste melding na een mislukte registratie |
| R8 | Nieuwe `accountService.ts`, `photoService.ts`, `profiel.tsx` | `004_delete_account.sql`, daarna `005_delete_account_lock.sql` |
| R9 | Nieuw scherm `app/privacy.tsx`, buiten `(app)`, anders is het zonder login niet bereikbaar | Geen |

Het scanscherm hoort in `groepen/`, want die map heeft al een `Stack`. Zo wordt het geen tab.

### 4.2 Story_012 tot Story_029

Geschreven op 29 december 2026, na de bouw. Alleen Story_016, Story_017 en Story_025 stonden al eerder in dit document. Story_013, Story_018, Story_020 en Story_028 veranderen niets aan de architectuur.

| Story | Onderdelen | Database |
| --- | --- | --- |
| Story_012 Akkoord bij registreren | `useRegisterFormStore.ts`, `login.tsx` | Geen |
| Story_014 Drie weergaven | `displayService.ts`, `DisplayModeProvider.tsx`, `useTheme.ts`, `theme/colors.ts`, `instellingen.tsx` | Geen |
| Story_015 Drie talen | `src/i18n/`, `languageService.ts`, `LanguageProvider.tsx`, en alle services door `AppError` (ADR007) | Geen |
| Story_016 Profielfoto | `avatarService.ts`, `photoService.ts`, `photoChangeClient.ts`, `usePhotoManager.ts`, `profiel.tsx`, `Avatar` | Geen, de leesregel staat in 002 |
| Story_017 Groepsbanner | `groupService.ts`, `photoService.ts`, `photoChangeClient.ts`, `groepen/`, `GroupBanner`, `GroupCard` | `008_group_banner.sql` |
| Story_019 Naar Home na het posten | `useRatingToastStore.ts`, `useRatingToast.ts` | Geen |
| Story_021 Café van de hotspot | `cafeService.ts`, `readAllRows.ts`, `cafe/[id].tsx` | Geen |
| Story_022 Feeds per 20 | `feedService.ts`, `useRatingFeed.ts`, `utils/feedPages.ts`, `RatingFeed` | Geen |
| Story_023 Rating in detail | `feedService.getRatingDetail`, `useDetail.ts`, `details/[id].tsx` | Geen |
| Story_024 Wie ratete deze topper | `topBeerService.ts`, `utils/topBeerPeriod.ts`, `topbier/[id].tsx` | Geen |
| Story_025 Likes | `likeService.ts`, `useLikeStore.ts`, `useLoadLikes.ts`, `useLikers.ts`, `LikeButton`, `LikersCard` | `009_likes.sql` |
| Story_026 Uitleg | `authService.ts`, `userMetadata.ts`, `useIntro.ts`, `uitleg.tsx` | Geen. `seen_intro` staat in de metadata van Supabase Auth |
| Story_027 Eisen van de opdracht | `useProfileCardStore.ts`, `userMetadata.ts`, `utils/withTimeLimit.ts` | Geen |
| Story_029 Periode op Home | `utils/feedPeriod.ts`, `since` in `feedService.ts` en `homeService.ts`, `app/(app)/index.tsx` | Geen |

`007_fix_cafe_cities.sql` hoort bij geen story. Ze herstelt de stad van 18 cafés.

## 5. Afspraken voor het bouwen

### 5.1 Posten, migraties en beveiliging

**Rating met foto en locatie posten**

1. Foto verkleinen en uploaden.
2. Bier en café zoeken of toevoegen.
3. De rating opslaan, met het pad van de foto en de locatie.
4. De rating delen met de groepen.

- Mislukt stap 1, dan stopt alles en blijft het formulier staan.
- Mislukt stap 2 of 3, dan verwijdert de app de foto weer.
- Mislukt stap 4, dan blijven de rating en de foto bestaan. Dat is het bestaande gedrag (`RatingShareError`).

**Migraties**

- Volgorde: 001 tot 009. Vanaf 002 is elk script herhaalbaar. 005 vervangt de functie uit 004, zodat verwijderingen van accounts op elkaar wachten (ADR005). Voer je 004 later opnieuw uit, voer dan ook 005 opnieuw uit, anders is die vergrendeling weg.
- Loïc voert een migratie uit **vóór** de code die ze nodig heeft, gestart of gepubliceerd wordt. De live PWA blijft intussen werken met de oude code.
- 002 moet actief zijn vóór iemand een foto kan uploaden.
- Stand op 29 december 2026: alles is uitgevoerd in Supabase, behalve dat 005 **niet bevestigd** is.

**Beveiliging, niet onderhandelbaar**

- De app bevat alleen de anon key, nooit de service role key.
- Een controle in de app is er voor het gemak. De echte controle staat in RLS, checks en databasefuncties.
- De sessie staat op Android alleen in SecureStore. Geen AsyncStorage. Ook de weergave en de taal staan op Android in SecureStore, los van het account.
- Tokens, foto-URL's en coördinaten komen niet in logs.
- Een functie met `security definer` gebruikt `set search_path = ''`, werkt alleen voor `auth.uid()` en is alleen uitvoerbaar door `authenticated`. Eén uitzondering die de app oproept: `is_username_taken` (006) werkt ook zonder login en geeft alleen ja of nee. Triggerfuncties kan niemand rechtstreeks uitvoeren.
- Toestemming wordt pas gevraagd bij gebruik. Geen microfoon en geen locatie op de achtergrond.

### 5.2 Patronen uit de latere stories

Geschreven op 29 december 2026, na de bouw, op basis van de code.

**Feeds**

- Een feed laadt 20 ratings, de nieuwste eerst. "Meer laden" gaat verder na de laatste rating, op tijd en id. Een nieuwe rating geeft zo geen dubbels of gaten.
- Home, een groep en een café gebruiken dezelfde `readFeedRatings` en `useRatingFeed`.
- Mijn ratings werkt anders: de app haalt alles op, zodat sorteren en zoeken kloppen, en toont het per 20.
- De periode op Home (1, 7, 30 of 365 dagen, of Altijd) is een grens in de databasevraag. Home begint met Altijd en onthoudt de keuze niet na het sluiten. De toppers en de week in cijfers gaan altijd over 7 dagen.
- Supabase geeft hoogstens 1000 rijen per vraag. Gebruik `readAllRows` als alles nodig is.

**Detailschermen**

- `details/`, `cafe/` en `topbier/` krijgen een id in de URL. De database bepaalt wat je ziet. De app zegt niet of een rating weg is of verborgen (BR-80).
- Een topper krijgt ook het begin van de week van Home mee. Zo telt de lijst dezelfde ratings als de kaart.
- `useGoBack` regelt de terugknop op het scherm en die van Android samen.

**Likes**

- Likes komen in een aparte vraag, nooit in die naar ratings. Mislukt die, dan werkt de feed gewoon, zonder hartjes.
- Een koppeltabel tussen `ratings` en `profiles` krijgt een eigen `id` als sleutel. Anders weigert de API `author:profiles(...)` (PGRST201) en vallen alle feeds weg.
- De store toont een like meteen en zet hem terug als het bewaren mislukt.

**Gegevens bij de login**

- Gebruik nooit `supabase.auth.updateUser` of `getUser`. Die kunnen de sessie van een ander account overschrijven of wissen (review N75). `userMetadata.ts` doet dit met een eigen `fetch` naar Supabase Auth. Dat is de enige Supabase-call zonder supabase-js.

**Weergave en taal**

- Beide worden synchroon gelezen vóór het eerste scherm. Op web leest `public/index.html` dezelfde sleutels.
- Een andere keuze bouwt het scherm niet opnieuw op, dus ingevulde velden blijven staan.

**Tijdslimieten**

- React Native heeft op Android zelf geen limiet. Een fotowijziging heeft er een in `photoChangeClient.ts` (ADR006). Een like, de uitleg en de metadata stoppen na 15 seconden (`withTimeLimit.ts`).

**Diensten buiten Supabase**

- De plaatsnaam komt op Android van de plaatsnaamdienst van het toestel. "Open in kaart" geeft de plek door aan Google Maps. De QR-scanner gebruikt ML Kit van Google op het toestel. De privacyverklaring vermeldt ze. Ze staan niet in het diagram.

## 6. Risico's

| Risico | Aanpak |
| --- | --- |
| **Offline starten met een verlopen token.** Supabase geeft dan geen sessie terug, hoewel ze nog bewaard is. De gebruiker ziet het loginscherm | Opgelost in Story_001: `onSessionRefreshed` herstelt op Android de gebruiker als de sessie vernieuwd is. Zonder internet kan het loginscherm wel nog even verschijnen |
| De verbinding valt weg nadat de rating opgeslagen is, maar vóór het antwoord. De app denkt dat het mislukte en verwijdert de foto. Opnieuw posten geeft een dubbele rating | Aanvaard: kleine kans. Een rating zonder vindbare foto moet gewoon zonder foto tonen |
| Opruimen van een foto mislukt, bijvoorbeeld zonder internet (AF-05) | Aanvaard: alleen de eigenaar kan ze lezen, en ze verdwijnt bij het verwijderen van zijn account |
| Een fout in een migratie raakt de live PWA | Alleen aanvullen, daarna ook de PWA nakijken |
| Geen automatische native tests | Handmatig testen op Android, met `gsm-tests.md`. Losse logica staat in aparte functies en heeft unit tests: `tests/unit/` (Vitest, 25 bestanden) en `tests/*.test.mjs` (`node --test`, 10 bestanden). Die testen geen echt toestel |
| Migratie 005 is niet bevestigd. Zonder 005 kan een groep verdwijnen als de maker en zijn opvolger tegelijk hun account verwijderen | Loïc kijkt dit na in Supabase. Opnieuw uitvoeren mag |
| Twee Expo-pakketten kunnen botsen in de webbundel (T4) | `expo-image-manipulator` alleen in `photoJpeg.ts`, dat niet in de webbundel zit. `tests/web-bundle.test.mjs` bewaakt dit |
| Meer dan 1000 gedeelde ratings in 7 dagen: `readRatingsSince` leest geen tweede bladzijde. Toppers en hotspot tellen dan niet alles | Gezien op 29 december 2026, nog niet beslist. Kleine kans bij vriendengroepen |

## 7. Ontbrekende richtlijnen en open vragen

Er is geen aparte architectuurrichtlijn van school in deze repo. We toetsen aan de schoolregels in `CLAUDE.md`.

Stand op 29 december 2026, overgenomen uit hoofdstuk 7 en 9.5 van `analysis.md`:

| ID | Stand | Antwoord | Bron |
| --- | --- | --- | --- |
| OQ-01 Regio | Beslist door Loïc op 22 december 2026 | `eu-central-1` (Frankfurt) | `stories.md`, Story_010 en de tabel onderaan (commit 9fb010d) |
| OQ-02 Contactadres | Beslist door Loïc op 22 december 2026 | Het e-mailadres van Loïc, in `app/privacy.tsx` | `design.md`, "Beslist: OQ-02" (commit 4ac33bc) |
| OQ-03 Alleen Android | Beslist door Loïc op 22 december 2026 | Alleen Android is goed. Een antwoord van de lector staat niet in de repo | `stories.md`, de tabel onderaan (commit 9fb010d) |
| OQ-04 Logboek | **Open**, blokkeert niet | Is `auth.audit_log_entries` gevuld in Supabase? Tot dan zegt de privacytekst "kunnen" | `stories.md`, Story_013 |

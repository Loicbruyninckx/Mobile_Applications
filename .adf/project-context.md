# Projectcontext: Bierapp

- **Laatst bijgewerkt:** 29 december 2026, nadat alle 29 stories gebouwd waren. Bron: de code op `opdracht-2-native`, `README.md`, de documenten in `.adf/work-items/bierapp-native/` en meldingen van Loïc.
- **Eerste versie:** 22 december 2026, vóór de bouw van de native app. De analyse en de architectuur zijn op die eerste versie gebaseerd, niet op deze. De oude tekst staat in de git-geschiedenis van dit bestand.

## Stand van zaken

- Schoolproject voor UCLL Mobile Applications, gemaakt door één student (Loïc).
- **Opdracht 1, de PWA,** staat live vanaf `main`: https://bierapp-loic.vercel.app
- **Opdracht 2, de native app (versie 2.0.0),** is gebouwd. **Deadline: 31 december 2026.** Alle 29 stories staan op `Done` in `story-execution-tracker.md`.
- `main` en `opdracht-2-native` hebben sinds 29 december 2026 dezelfde code. Het verdere werk gebeurt op `opdracht-2-native`.
- Doelplatform is **Android** (antwoord van Loïc). Een iOS-build is er niet.
- De PWA en de native app delen één codebase en één Supabase-database. Een databasewijziging raakt dus ook de live PWA.
- **Gebruikerstest:** testers gebruikten de app op 28 december 2026. Hun feedback is verwerkt, en op 29 december testten ze de aangepaste versie opnieuw (gemeld door Loïc).
- **Nog te doen:** de link naar de nieuwe Android-build in `README.md` zetten.

## Product

- **Probleem:** studenten vergeten welke speciaalbieren ze lekker vonden en discussiëren lang over welk café ze kiezen.
- **Gebruikers:** studenten van 18 tot 25 in vriendengroepen: de bierliefhebber (houdt alles bij) en de groepsplanner (wil weten waar de groep naartoe gaat).
- **Gebruik:** op café, gsm in één hand, vaak een slechte verbinding. Raten moet snel gaan, met grote knoppen.
- **Verschil met Untappd:** privé, rond je eigen vriendengroep.
- **Native functies:** een foto van je bier met de camera, je locatie bij die foto, en een groep joinen door een QR-code te scannen.
- **Buiten deze versie** (README): pushmeldingen, publicatie in de stores, ratings bewaren zonder internet, e-mail of wachtwoord wijzigen, en iOS.

## Stack

| Onderdeel | Keuze |
| --- | --- |
| App | Expo SDK 52, React Native 0.76.9 (New Architecture aan), React 18.3 |
| Navigatie | expo-router 4 met typed routes |
| Taal | TypeScript, strict, ook zonder ongebruikte variabelen en parameters |
| State | Zustand 5, vijf stores |
| Vertaling | i18next 27 en react-i18next 18, met expo-localization |
| Toestel | expo-camera, expo-image-picker, expo-image-manipulator, expo-location, expo-network, expo-secure-store, expo-clipboard |
| QR-code | react-native-qrcode-svg (tonen), expo-camera (scannen) |
| Backend | Supabase: Auth, Postgres met RLS, Storage |
| Web | react-native-web, Metro, output `single` |
| Tests | Vitest 3 en `node --test`, Cypress 13 (E2E op web), Storybook 10 (primitives) |
| Node | 22 of hoger |

De alias `@/*` naar `src/*` staat in `tsconfig.json`, maar de code gebruikt relatieve imports.

## Schermen

| Route | Inhoud |
| --- | --- |
| `app/_layout.tsx` | Weergave, taal, fonts, sessie, veilige zone en de offline balk boven elk scherm |
| `app/login.tsx` | Inloggen en registreren, met akkoord voor de privacyverklaring en de taalkeuze |
| `app/privacy.tsx` | Privacyverklaring, ook zonder account |
| `app/+not-found.tsx` | Onbekend adres |
| `app/(app)/_layout.tsx` | Stuurt niet-ingelogde gebruikers naar `/login`. Eigen tabbalk met 5 tabs |
| `app/(app)/index.tsx` | Home: actieve vrienden, week in cijfers, toppers, hotspot, en de feed van al je groepen per periode |
| `app/(app)/toevoegen.tsx` | Bier raten: bier en café, score, review, foto, locatie, delen met groepen. Grootste scherm (630 regels) |
| `app/(app)/mijn-ratings.tsx` | Eigen ratings, sorteren en zoeken |
| `app/(app)/details/[id].tsx` | Een rating: grote foto, volledige review, café en likes |
| `app/(app)/cafe/[id].tsx` | Het café van de hotspot, met het gemiddelde en de ratings van je groepen |
| `app/(app)/topbier/[id].tsx` | Wie een topper ratete, en met welke score |
| `app/(app)/groepen/index.tsx` | Groepen bekijken, maken en joinen met een code |
| `app/(app)/groepen/scan.tsx` | QR-code scannen. Alleen op Android, op web kom je op Groepen |
| `app/(app)/groepen/[id].tsx` | Een groep: banner, code en QR-code, leden en de feed van die groep |
| `app/(app)/profiel.tsx` | Naam en profielfoto wijzigen, privacyverklaring, uitloggen, account verwijderen |
| `app/(app)/instellingen.tsx` | Weergave en taal, en de weg naar naam, profielfoto en uitleg |
| `app/(app)/uitleg.tsx` | Uitleg, één keer per account, zonder tabbalk |

- De 5 tabs zijn Home, Ratings, Bier raten, Groepen en Profiel. De andere schermen in `app/(app)/` zijn geen tab. `groepen/` heeft een eigen Stack in `app/(app)/groepen/_layout.tsx`.
- `useGoBack` regelt de terugknop op het scherm en die van Android samen.
- Schermen laden hun data via een service als ze in beeld komen, en opnieuw als het internet terug is (`useLoadOnFocus`). Er is geen datacache. Uitzondering: het groepsscherm `groepen/[id].tsx` laadt niet vanzelf opnieuw als het internet terug is.
- Feeds komen per 20 ratings, met "Meer laden".

## Services (`src/services`)

| Bestand | Verantwoordelijkheid |
| --- | --- |
| `supabaseClient.ts` | Eén gedeelde client. Stopt met een fout als de twee `EXPO_PUBLIC_`-variabelen ontbreken |
| `secureSessionStorage.ts` | De sessie op native, in stukken in SecureStore. Op web blijft het localStorage |
| `authService.ts` | Login, registreren, logout, sessie, gebruikersnaam wijzigen, uitleg gezien |
| `userMetadata.ts` | Gegevens bij de login lezen en bewaren, zonder de sessie op het toestel te wijzigen |
| `accountService.ts` | Account verwijderen: eerst de foto's, dan het account, dan de sessie |
| `avatarService.ts` | Eigen profielfoto lezen, bewaren en verwijderen |
| `ratingService.ts` | Bieren en cafés zoeken en maken, eigen ratings, `addRating` |
| `feedService.ts` | Feeds per stuk, ratings sinds een tijdstip, één rating in detail |
| `homeService.ts`, `cafeService.ts`, `topBeerService.ts` | De data voor Home, het caféscherm en het scherm van een topper |
| `likeService.ts` | Likes lezen, geven en weghalen, en wie een rating leuk vindt |
| `groupService.ts` | Groepen, leden, banner, joinen met een code en de inhoud van de QR-code (`BIERAPP:<code>`) |
| `photoService.ts` | Foto kiezen of maken, uploaden, verwijderen en signed URLs (1 uur) |
| `photoChangeClient.ts` | Een client met tijdslimiet voor het wijzigen van foto's |
| `photoJpeg.ts`, `photoJpeg.web.ts`, `photoJpegSettings.ts` | Een foto verkleinen tot een JPEG van hoogstens 1280 breed, zonder gps-gegevens |
| `cameraService.ts`, `locationService.ts`, `networkService.ts`, `clipboardService.ts` | Toestelfuncties en toestemmingen |
| `displayService.ts`, `languageService.ts` | Weergave en taal bewaren op het toestel, los van het account |
| `rowParsers.ts`, `readAllRows.ts` | Rijen omzetten naar getypte objecten, en meer dan 1000 rijen lezen |
| `itemService.ts` | Restant van de starter, niet geïmplementeerd. Geen scherm gebruikt het |

Vaste patronen:

- Een fout voor de gebruiker is een `AppError` met een vertaalsleutel (`src/i18n/AppError.ts`). Het scherm vertaalt ze, zodat de melding meewisselt van taal.
- Een optionele databasekolom wordt een optioneel veld in TypeScript.
- Een nieuwe kolom vraagt een aanpassing van het type in `src/types`, de `*_COLUMNS`-constante en de `to...`-functie in `rowParsers.ts`.
- `addRating` is geen transactie: eerst de foto, dan bier en café, dan de rating, dan `rating_shares`. Mislukt de rating, dan verdwijnt de foto weer. Mislukt alleen het delen, dan volgt `RatingShareError` en blijft de rating bestaan.
- Importeer `expo-image-manipulator` alleen in `photoJpeg.ts`. In de webbundel botst het met `expo-network`.
- De likes zijn een aparte vraag. Mislukt die, dan werkt de feed gewoon, zonder hartjes.

## State, hooks en teksten

| Store (`src/state`) | Inhoud |
| --- | --- |
| `useAuthStore.ts` | Login, gebruiker en eigen profielfoto |
| `useLikeStore.ts` | Likes per rating, gedeeld door alle feeds en het detailscherm |
| `useRegisterFormStore.ts` | Het ingevulde loginformulier. Alleen in het geheugen, want er staat een wachtwoord in |
| `useRatingToastStore.ts` | De melding op Home na het posten |
| `useProfileCardStore.ts` | Welke kaart Profiel opent vanuit Instellingen |

- **Hooks (`src/hooks`):** providers voor weergave (`DisplayModeProvider`), taal (`LanguageProvider`) en netwerk (`NetworkProvider` in `useNetwork.tsx`). Daarnaast onder meer `useLoadOnFocus`, `useDetail`, `useRatingFeed`, `usePhotoManager` en `useGoBack`.
- **Teksten (`src/i18n`):** `nl.json`, `fr.json` en `en.json`. Een ontbrekende of foute sleutel is een typefout. De app start in de taal van het toestel, en anders in het Engels.

## Datamodel (`supabase/migrations`)

| Tabel | Belangrijkste kolommen en regels |
| --- | --- |
| `profiles` | `id` = login-id, `username` (3 tot 30 tekens, uniek zonder hoofdlettergevoeligheid), `avatar_url` |
| `beers` | `name`, `brewery`, `style`, `abv`. Naam + brouwerij is uniek |
| `cafes` | `name`, `city`. Samen uniek |
| `ratings` | `user_id`, `beer_id`, `cafe_id` (optioneel), `score` 1 tot 5, `review` (max. 500), `photo_url`, `latitude`, `longitude`, `location_label`. Zonder foto geen locatie |
| `groups` | `name` (max. 50), `photo_url` (de banner), `invite_code` (6 tekens, uniek, door de database gemaakt), `created_by` |
| `group_members` | `group_id` + `user_id`, `joined_at` |
| `rating_shares` | Met welke groepen een rating gedeeld is |
| `rating_likes` | `rating_id` + `user_id`, samen uniek. Maak daar nooit de primaire sleutel van, want dan vallen alle feeds weg |

| Migratie | Wat het doet | In Supabase |
| --- | --- | --- |
| `001_init.sql` | Tabellen, triggers, RLS en de bucket `photos` | Uitgevoerd |
| `002_photo_privacy.sql` | Foto alleen zichtbaar voor wie de rating of het profiel mag zien | Uitgevoerd |
| `003_rating_location.sql` | Locatie bij een rating | Uitgevoerd |
| `004_delete_account.sql` | Functie `delete_own_account` | Uitgevoerd |
| `005_delete_account_lock.sql` | Verwijderingen van accounts wachten op elkaar | **Niet bevestigd** |
| `006_username_taken.sql` | Functie `is_username_taken`, ook zonder login | Uitgevoerd |
| `007_fix_cafe_cities.sql` | Herstelt de stad van 18 cafés | Uitgevoerd |
| `008_group_banner.sql` | Rechten op de banner van een groep | Uitgevoerd, gezien op 29 december 2026 |
| `009_likes.sql` | Tabel `rating_likes` met RLS | Uitgevoerd, gezien op 29 december 2026 |

- Triggers maken een profiel bij registratie en zetten de maker van een groep meteen bij de leden. Krijgt een groep een andere maker, dan wordt de banner leeg.
- Joinen kan alleen via de functie `join_group_by_code`. Er is bewust geen insert-policy op `group_members`.
- `delete_own_account` geeft een groep eerst aan het lid dat er het langst in zit. Een groep zonder ander lid verdwijnt mee, net als de ratings en likes van de gebruiker.
- Testdata staat in `supabase/`: `seed-bieren.sql`, `seed-cafes-1.sql` en `seed-cafes-2.sql`. `seed.sql` is alleen voor Cypress.

## RLS en opslag

RLS staat aan op alle tabellen. Zonder login lees je geen gegevens. Alleen de functie `is_username_taken` werkt ook zonder login en geeft enkel ja of nee.

| Gegevens | Lezen | Schrijven |
| --- | --- | --- |
| Profielen | Jezelf en groepsgenoten | Alleen je eigen profiel |
| Bieren en cafés | Iedereen die ingelogd is | Alleen toevoegen, niet wijzigen of verwijderen |
| Groepen | Leden en maker | Maker wijzigt en verwijdert, ook de banner |
| Groepsleden | Leden van dezelfde groep | Alleen jezelf verwijderen |
| Ratings, met locatie | Eigen, of gedeeld met een groep waar je in zit | Alleen je eigen ratings |
| Rating delen | Eigenaar en groepsleden | Alleen je eigen rating, met je eigen groepen |
| Likes | Bij elke rating die je mag zien | Alleen je eigen like toevoegen of verwijderen |
| Bucket `photos` (privé) | Je eigen map, en foto's bij een rating, profiel of groepsbanner die je mag zien | Alleen in je eigen map `<user-id>/` |

De database bewaart een pad en geen URL. De app toont foto's met signed URLs.

## UI en design

- Drie weergaven: Normaal (donker met lime), Zwart op wit en Wit op zwart. Kleuren en fonts staan in `src/theme/colors.ts`. Gebruik ze via `useColors` of `createThemedStyles` uit `src/hooks/useTheme.ts`.
- `src/components/primitives` heeft 26 basiscomponenten. Alleen `ScrollTopButton` heeft geen story. `src/components` bevat 44 samengestelde componenten.
- `Screen` is de basis van elk scherm: veilige zone, scrollen, vernieuwen door te trekken en tikken met het toetsenbord open.
- Wireframes van de PWA-schermen staan alleen lokaal bij Loïc, in de map `docs`. De ontwerpen van de native app staan in `design.md`.
- `testID` staat op de belangrijkste elementen. Op web wordt dat `data-testid`, en daar steunt Cypress op.

## Tests en kwaliteit

Resultaten van 29 december 2026, uit `test-results.md`. Voor dit bestand zijn de tests niet opnieuw uitgevoerd.

| Soort | Waar | Resultaat |
| --- | --- | --- |
| Unit tests (Vitest) | `tests/unit/`, 25 bestanden | Alles geslaagd |
| Oudere tests (`node --test`) | `tests/*.test.mjs`, 10 bestanden | Alles geslaagd |
| Cypress | `cypress/e2e/`, 44 bestanden | 496 van 496 geslaagd |
| Typecheck | `npx tsc --noEmit` | Alleen de bekende TS2307 in `*.stories.tsx` |
| Webbuild | `npx expo export -p web` | Geslaagd |

- Een deel van de Cypress-tests gebruikt een nagebootste server (`cypress/support/fakeBackend.ts`). Een ander deel schrijft in de echte Supabase-database en ruimt daarna op.
- Cypress vraagt een draaiende webversie op poort 8081, `.env`, `cypress.env.json` (voorbeeld: `cypress.env.example.json`) en de data uit `supabase/seed.sql`.
- **Op een gsm:** Loïc meldde op 29 december 2026 dat alle tests uit `gsm-tests.md` in orde zijn, op een OnePlus Nord 3 5G (Android 16), twee Samsungs en een Nokia (modellen niet genoteerd). Er zijn geen waarnemingen per test.
- Story_028 en Story_029 zijn achteraf nagekeken door `adf-code-reviewer` op 29 december 2026: geslaagd met opmerkingen, 8 kleine punten, waarvan 7 open (N79 tot N85).
- Er zijn geen automatische tests op Android, geen linter en geen CI.

## Build en omgeving

| Doel | Commando of instelling |
| --- | --- |
| Web lokaal | `npm run web` |
| Webbuild | `npx expo export -p web`, uitvoer in `dist/` |
| Unit tests | `npm run test:unit` en `node --test tests/*.test.mjs` |
| E2E | `npm run cypress:run`, terwijl de webversie draait |
| Storybook | `npm run storybook` |
| Live PWA | Vercel publiceert elke push naar `main`. `vercel.json` stuurt alle routes naar `index.html` |
| Android, development | `npx eas-cli build --platform android --profile development`, daarna `npm run start -- --dev-client` |
| Android, `.apk` | `npx eas-cli build --platform android --profile preview` |

- `app.json`: package `be.loicbruyninckx.bierapp`, met toestemming voor camera en locatie. Microfoon en locatie op de achtergrond zijn geblokkeerd.
- Expo Go volstaat niet. Een nieuw native pakket vraagt een nieuwe build.
- PWA-bestanden: `public/index.html`, `public/manifest.json` en `public/sw.js` (cache `bierapp-v3`).
- Omgevingsvariabelen in `.env`: `EXPO_PUBLIC_SUPABASE_URL` en `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Voor een `.apk` staan ze ook op expo.dev. Waarden horen nooit in git of in dit bestand.
- E-mailbevestiging staat uit in Supabase (antwoord van Loïc): een nieuw account is meteen ingelogd.
- Op eduroam kan de gsm de laptop niet bereiken. Gebruik een hotspot of `npm run tunnel -- --dev-client`.

## Wat er nog niet is

De volledige lijst staat in `README.md` bij "Bekende beperkingen".

- **Meldingen:** geen pushmeldingen, ook niet bij een like of een nieuwe rating.
- **Zonder internet:** er is een balk en je formulier blijft staan, maar ratings worden niet bewaard op het toestel.
- **Ratings:** een geposte rating, foto of locatie kan je in de app niet wijzigen of verwijderen.
- **Groepen:** verlaten of verwijderen kan niet in de app. Een groepscode vervalt niet.
- **Account:** e-mail en wachtwoord wijzigen kan niet.
- **Alleen op Android:** foto's maken in de app en QR-codes scannen. Op web kies je een foto uit je bestanden en typ je de code.
- **Niet bewezen:** een account met foto's, ratings en groepen verwijderen is niet automatisch getest in de echte database. De Franse en Engelse teksten zijn niet nagelezen door iemand die de taal goed kent.
- **Restanten van de starter:** `src/services/itemService.ts`, `src/types/Item.ts` en `src/components/ItemCard.tsx`. Geen scherm gebruikt ze. Ook de primitives `Menu` en `Container` worden in geen enkel scherm gebruikt.

## Randvoorwaarden

De volledige regels staan in `CLAUDE.md`. Voor elke wijziging geldt vooral:

- De mappenstructuur blijft, de UI bestaat uit primitives en API-calls staan alleen in `src/services`.
- Geen `null`, geen `never`, en geen `as` zonder reden in commentaar. Waar React, Expo of Supabase `null` verplicht, blijft het op die plaats.
- Een nieuwe tekst komt in de drie taalbestanden.
- Expo-pakketten alleen met `npx expo install`.
- Databasewijzigingen zijn nieuwe migraties. Loïc voert ze zelf uit.
- De PWA moet blijven werken. Test native code daarom ook op web.

## Risico's

- **Tijd:** nog twee dagen tot de deadline op het moment van bijwerken.
- **Gedeelde database:** een foute migratie breekt ook de live PWA. Nieuwe kolommen horen optioneel te zijn.
- **Migratie 005:** zolang die niet bevestigd is, kan een groep verdwijnen als de maker en zijn opvolger tegelijk hun account verwijderen. Opnieuw uitvoeren mag.
- **Privacy:** een signed URL blijft tot 1 uur werken, ook voor wie intussen geen toegang meer heeft. Foto's en locatie zijn gevoelig.
- **Geen automatische native tests:** gedrag op Android wordt met de hand getest.

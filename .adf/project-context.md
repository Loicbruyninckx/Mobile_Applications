# Projectcontext: Bierapp

Laatst bijgewerkt: 22 december 2026, op basis van `README.md`, `CLAUDE.md`, `docs/stappenplan.md`, de code op `opdracht-2-native` en antwoorden van Loïc.

## Stand van zaken

- Schoolproject voor UCLL Mobile Applications, gemaakt door één student (Loïc).
- **Opdracht 1, de PWA, is af** en staat live vanaf `main`: https://bierapp-loic.vercel.app
- **Opdracht 2 is de native app**, op de branch `opdracht-2-native`. **Deadline: 31 december 2026.**
- Doelplatform is **Android** (antwoord van Loïc). Een iOS-build is niet nodig. Testen kan op een Android-gsm en een Android-emulator.
- De PWA en de native app delen één codebase en één Supabase-database. Een databasewijziging raakt dus ook de live PWA.
- Op deze branch is er nog geen code voor de native app: `app/`, `src/`, `supabase/` en `cypress/` zijn gelijk aan `main`.

## Product

- **Probleem:** studenten vergeten welke speciaalbieren ze lekker vonden en discussiëren lang over welk café ze kiezen.
- **Gebruikers:** studenten van 18 tot 25 in vriendengroepen: de bierliefhebber (houdt alles bij) en de groepsplanner (wil weten waar de groep naartoe gaat).
- **Gebruik:** op café, gsm in één hand, vaak een slechte verbinding. Raten moet snel gaan, met grote knoppen onderaan.
- **Verschil met Untappd:** privé, rond je eigen vriendengroep.
- **Roadmap native** (README): foto van je bier met locatie, groep joinen via QR-code, meldingen. De definitieve scope wordt in de analyse vastgelegd.
- **Buiten scope** (stappenplan): aanbevelingen, prijzen en beschikbaarheid, agenda-koppeling, wijn en cocktails.

## Stack

| Onderdeel | Keuze |
| --- | --- |
| App | Expo SDK 52, React Native 0.76.9 (New Architecture aan), React 18.3 |
| Navigatie | expo-router 4 met typed routes |
| Taal | TypeScript, strict, ook zonder ongebruikte variabelen en parameters |
| State | Zustand 5, alleen voor de login (`useAuthStore`) |
| Backend | Supabase: Auth, Postgres met RLS, Storage |
| Web | react-native-web, Metro, output `single` |
| Tests | Cypress 13 (E2E op web), Storybook 10 (primitives) |
| Node | v22 |

De alias `@/*` naar `src/*` staat in `tsconfig.json`, maar de bestaande code gebruikt relatieve imports.

## Schermen

| Route | Inhoud |
| --- | --- |
| `app/_layout.tsx` | Laadt fonts, start `useAuthStore.init`, `SafeAreaProvider` |
| `app/login.tsx` | Inloggen en registreren in één scherm |
| `app/(app)/_layout.tsx` | Stuurt niet-ingelogde gebruikers naar `/login`. Eigen tabbalk met 5 tabs |
| `app/(app)/index.tsx` | Home: actieve vrienden, week in cijfers, toppers, populairste café, feed met groepsfilter |
| `app/(app)/toevoegen.tsx` | Bier en café zoeken of toevoegen, score, review, delen met groepen. Grootste scherm (424 regels) |
| `app/(app)/mijn-ratings.tsx` | Eigen ratings, sorteren en zoeken |
| `app/(app)/groepen/index.tsx` | Groepen bekijken, maken en joinen met een code |
| `app/(app)/groepen/[id].tsx` | Leden en uitnodigingscode kopiëren |
| `app/(app)/profiel.tsx` | Naam, e-mail en uitloggen |
| `app/(app)/details/[id].tsx` | Restant van de starter, met voorbeeldtekst en `console.log` |

Schermen laden hun data zelf met `useFocusEffect` en een service, en bewaren die in lokale state. Er is geen datacache: elke focus haalt opnieuw op.

## Services (`src/services`)

| Bestand | Verantwoordelijkheid |
| --- | --- |
| `supabaseClient.ts` | Eén gedeelde client, leest twee `EXPO_PUBLIC_`-variabelen en stopt met een fout als ze ontbreken |
| `authService.ts` | Login, registreren, logout, sessie lezen, fouten vertalen |
| `ratingService.ts` | Bieren en cafés zoeken en maken, eigen ratings, groepsfeed (maximaal 50), `addRating` |
| `groupService.ts` | Groepen, leden, maken, `normalizeInviteCode`, `joinGroupByCode` |
| `homeService.ts` | Berekent alle data voor Home in de app en maakt signed URLs (1 uur) voor foto's |
| `rowParsers.ts` | Zet databaserijen (snake_case) om naar getypte objecten (camelCase), zonder `null` of `as` |
| `clipboardService.ts` | Kopiëren met expo-clipboard |
| `itemService.ts` | Restant van de starter, niet geïmplementeerd |

Vaste patronen:

- Services gooien een `Error` met een Nederlandse tekst. Het scherm toont `message`.
- Een optionele databasekolom wordt een optioneel veld in TypeScript.
- Een nieuwe kolom vraagt een aanpassing van het type in `src/types`, de `*_COLUMNS`-constante en de `to...`-functie in `rowParsers.ts`.
- `addRating` is geen transactie: eerst bier en café, dan de rating, dan `rating_shares`. Mislukt alleen het delen, dan volgt `RatingShareError` en blijft de rating bestaan.

## Datamodel (`supabase/migrations/001_init.sql`)

| Tabel | Belangrijkste kolommen en regels |
| --- | --- |
| `profiles` | `id` = login-id, `username` (3 tot 30 tekens, uniek zonder hoofdlettergevoeligheid), `avatar_url` |
| `beers` | `name`, `brewery`, `style`, `abv`. Naam + brouwerij is uniek |
| `cafes` | `name`, `city`. Samen uniek |
| `ratings` | `user_id`, `beer_id`, `cafe_id` (optioneel), `score` 1 tot 5, `review` (max. 500), `photo_url` |
| `groups` | `name` (max. 50), `photo_url`, `invite_code` (6 tekens, uniek, door de database gemaakt), `created_by` |
| `group_members` | `group_id` + `user_id`, `joined_at` |
| `rating_shares` | Met welke groepen een rating gedeeld is |

- Triggers maken een profiel bij registratie en zetten de maker van een groep meteen bij de leden.
- Joinen kan alleen via de functie `join_group_by_code`. Er is bewust geen insert-policy op `group_members`.
- Een profiel volgt de login via `on delete cascade`. Ook `groups.created_by` staat op cascade: verdwijnt de maker, dan verdwijnt de groep voor iedereen.

## RLS

RLS staat aan op alle tabellen. Alleen ingelogde gebruikers hebben toegang.

| Gegevens | Lezen | Schrijven |
| --- | --- | --- |
| Profielen | Jezelf en groepsgenoten | Alleen je eigen profiel |
| Bieren en cafés | Iedereen die ingelogd is | Alleen toevoegen, niet wijzigen of verwijderen |
| Groepen | Leden en maker | Maker wijzigt en verwijdert |
| Groepsleden | Leden van dezelfde groep | Alleen jezelf verwijderen |
| Ratings | Eigen, of gedeeld met een groep waar je in zit | Alleen je eigen ratings |
| Rating delen | Eigenaar en groepsleden | Alleen je eigen rating, met je eigen groepen |
| Bucket `photos` (privé) | **Elke ingelogde gebruiker, alle foto's** | Alleen in je eigen map `<user-id>/` |

De leesregel op `photos` is te ruim en moet strenger zijn voordat gebruikers foto's kunnen uploaden.

## UI en design

- Donker thema met lime als accent. Kleuren en fonts staan in `src/theme/colors.ts`, wireframes van alle PWA-schermen in `docs/wireframes/` (alleen lokaal).
- `src/components/primitives` heeft 21 basiscomponenten, elk met een story. `src/components` bevat de samengestelde componenten.
- `PhotoBox`, `FeedCard` en `TopBeerCard` kunnen al een foto tonen.
- `testID` staat op de belangrijkste elementen. Op web wordt dat `data-testid`, en daar steunt Cypress op.

## Tests en kwaliteit

- **Cypress:** 8 E2E-tests in 3 bestanden: inloggen (3), bier raten (2) en groep joinen (3).
- De E2E-tests draaien tegen de echte Supabase-database. Ze vragen een draaiende webversie op poort 8081, `.env`, `cypress.env.json` en de data uit `supabase/seed.sql`. Taken in `cypress/tasks` ruimen testratings op.
- Voor deze context zijn de Cypress-tests en de webbuild niet uitgevoerd.
- **Typecheck:** `npx tsc --noEmit` geeft op 22 december 2026 21 fouten, allemaal de bekende TS2307 in `*.stories.tsx`.
- Er zijn geen unit tests, geen native tests, geen linter en geen CI.

## Build en omgeving

| Doel | Commando of instelling |
| --- | --- |
| Web lokaal | `npm run web` |
| Webbuild | `npx expo export -p web`, uitvoer in `dist/` |
| E2E | `npm run cypress:run`, terwijl de webversie draait |
| Storybook | `npm run storybook` |
| Live PWA | Vercel publiceert elke push naar `main`. `vercel.json` stuurt alle routes naar `index.html` |
| Native | `eas.json` heeft de profielen `development`, `preview` en `production` |

- PWA-bestanden: `public/index.html`, `public/manifest.json` en `public/sw.js` (cache `bierapp-v3`).
- Omgevingsvariabelen in `.env`: `EXPO_PUBLIC_SUPABASE_URL` en `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Waarden horen nooit in git of in dit bestand.
- E-mailbevestiging staat uit in Supabase (antwoord van Loïc): een nieuw account is meteen ingelogd.
- Op eduroam kan de gsm de laptop niet bereiken. Gebruik een hotspot of `npm run tunnel`.

## Wat er nog niet is

**Nodig voor een native build**

- `app.json` heeft geen `android.package` en geen toestemmingen.
- `expo-dev-client` ontbreekt, terwijl het profiel `development` een development client vraagt.
- Pakketten voor camera, foto's, locatie, veilige opslag en netwerkstatus zijn niet geïnstalleerd.

**Gedrag op native**

- `supabaseClient.ts` geeft geen `storage` mee. Op native staat de sessie daardoor alleen in het geheugen en ben je na een herstart uitgelogd.
- Alleen de tabbalk gebruikt de veilige zone. `Screen` houdt geen rekening met de statusbalk of notch.
- Geen enkel scherm vangt het toetsenbord op.

**Functies**

- Foto's: kolom, bucket en weergave bestaan, maar kiezen en uploaden niet.
- Locatie: geen kolommen en geen code.
- QR-code tonen of scannen, en meldingen.
- Gebruikersnaam wijzigen, account verwijderen en een privacyverklaring.
- Een melding zonder internet. De service worker laat de PWA offline openen, maar data van Supabase wordt niet bewaard.

**Afwijkingen van de schoolregels**

- `Row.tsx` en `Stack.tsx` gebruiken `as keyof typeof styles` zonder uitleg, `Menu.tsx` geeft `null` terug.
- `Checkbox`, `Radio` en `Menu` hebben geen `accessibilityLabel` en `accessibilityRole`. Geen enkel scherm gebruikt ze.
- Een klikbare `Card` en de link in `WeekStats` hebben wel een rol, maar geen label.
- `cypress/support/env.ts` verwijst naar `cypress.env.example.json`, dat niet bestaat.

## Randvoorwaarden

De volledige regels staan in `CLAUDE.md`. Voor elke wijziging geldt vooral:

- De mappenstructuur blijft, de UI bestaat uit primitives en API-calls staan alleen in `src/services`.
- Geen `null`, geen `never`, en geen `as` zonder reden in commentaar.
- Expo-pakketten alleen met `npx expo install`.
- Databasewijzigingen zijn nieuwe migraties. Loïc voert ze zelf uit.
- De PWA moet blijven werken. Test native code daarom ook op web.

## Risico's

- **Tijd:** negen dagen tot de deadline op het moment van schrijven.
- **Gedeelde database:** een foute migratie breekt ook de live PWA. Nieuwe kolommen horen optioneel te zijn.
- **Privacy:** foto's en locatie zijn gevoeliger dan de huidige gegevens.
- **Geen automatische native tests:** gedrag op Android wordt met de hand getest.

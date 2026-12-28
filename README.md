## Over het project

Bierapp is een app voor studenten die met vrienden op café gaan. Je rate de speciaalbieren die je drinkt en ziet wat je vrienden lekker vonden en waar.

- **Live PWA:** https://bierapp-loic.vercel.app

- **Android-app (versie 2.0.0):** [LINK NAAR PREVIEW-BUILD]

De PWA is opdracht 1 en staat live vanaf `main`. De native app is opdracht 2 en staat op de branch `opdracht-2-native`. Beide gebruiken dezelfde code en dezelfde database. De live PWA heeft de nieuwe functies van versie 2.0.0 nog niet.

### Schermen

| Scherm | Wat je er doet |
| --- | --- |
| Inloggen / registreren | Een account maken of inloggen, de privacyverklaring lezen en de taal kiezen |
| Home | De groepsfeed: recente ratings van je vrienden, je week in cijfers, je topbier en het populairste café |
| Toevoegen | Een bier zoeken of toevoegen en het een score (1–5), een review en een café geven. Met een foto en je locatie als je dat wil |
| Mijn ratings | Al je ratings, sorteerbaar op score of datum |
| Groepen | Een groep maken, of joinen met een code of (op Android) een QR-code |
| Groepsdetail | De leden van een groep, de uitnodigingscode en de QR-code. De maker beheert er de banner |
| Profiel | Je profielfoto en gebruikersnaam wijzigen, de privacyverklaring lezen, uitloggen of je account verwijderen. Het tandwiel opent Instellingen |
| Instellingen | De weergave kiezen (Normaal, Zwart op wit of Wit op zwart) en de taal (Nederlands, Frans of Engels) |
| Pagina niet gevonden | Bij een onbekend adres: met een knop terug naar Home |

## Inloggen voor de lector

Gebruik dit demo-account op de live PWA of in de Android-app:

| |                |
| --- |----------------|
| E-mail | `loic@test.be` |
| Wachtwoord | `Loic1234!`    |

Het account zit in een groep met een paar ratings, zodat de feed meteen gevuld is. Je kan ook zelf een account aanmaken via *Registreren*.

> **Let op: verwijder het demo-account niet.** "Account verwijderen" op Profiel verwijdert het account definitief, met al zijn ratings en foto's, ook voor de live PWA. Niemand kan er dan nog mee inloggen. Wil je die functie testen, maak dan eerst een eigen testaccount via *Registreren*.

## De Android-app installeren

1. Open op je Android-gsm [LINK NAAR PREVIEW-BUILD] en download het `.apk`-bestand.
2. Open het bestand. Vraagt Android of je apps uit deze bron wil toestaan, sta dat dan toe.
3. Open Bierapp en log in met het demo-account of een eigen account.

De app staat niet in de Play Store. Een iOS-versie is er niet.

## Het idee

### Probleem

Studenten proeven op café veel verschillende speciaalbieren, maar vergeten welke ze lekker vonden en kiezen telkens opnieuw op gevoel. Moeten ze samen een café kiezen, dan wordt dat eindeloos discussiëren in de groepschat. Zo geven ze geld uit aan bieren die ze niet lekker vinden en verliezen ze tijd met plannen.


### Doelgroep

- **Gebruikers:** studenten van 18 tot 25 jaar die in vriendengroepen op café gaan en graag speciaalbier drinken.
- **Twee types gebruikers:**
  - *de bierliefhebber*, die alles wil bijhouden en zijn persoonlijke top wil zien;
  - *de groepsplanner*, die vooral wil weten waar de groep naartoe gaat.
- **Gebruikscontext:** op café, met de gsm in één hand en vaak een slechte verbinding. Daarom moet raten snel gaan, met grote knoppen onderaan het scherm.

### Wat ik bouw

1. **Account:** registreren, inloggen, uitloggen, je naam en profielfoto wijzigen en je account verwijderen.
2. **Bier raten:** naam, brouwerij, stijl, score van 1 tot 5, een korte review en het café, met een foto en locatie als je dat wil.
3. **Mijn ratings:** je persoonlijke lijst en top, sorteerbaar.
4. **Vriendengroepen:** een groep maken, met een banner als je dat wil, en joinen met een uitnodigingscode van 6 tekens of een QR-code.
5. **Groepsfeed:** de ratings van je groepsleden op het startscherm.

### Concurrenten

| Alternatief | Nadeel voor deze doelgroep |
| --- | --- |
| **Untappd** | Een publiek sociaal netwerk voor bierfanaten: veel functies en veel vreemden |
| **Notities-app op je gsm** | Niet gedeeld met je vrienden en niet sorteerbaar |

**Verschil:** Untappd is een publiek netwerk voor bierfanaten. Bierapp is privé en draait rond je eigen vriendengroep en de cafés waar jullie samen komen.

## Roadmap

**Opdracht 1, de PWA (1.0.0):** live. Account, bier raten, mijn ratings, groepen en groepsfeed.

**Opdracht 2, de native app (2.0.0):** alles hieronder is gebouwd, maar nog niet afgewerkt. Alle stories staan in de tracker op `Doing`, omdat er nog tests op een gsm openstaan.

| Onderdeel | Automatische tests (computer) | Test op een Android-gsm |
| --- | --- | --- |
| Ingelogd blijven na een herstart | Geslaagd | Nog te doen |
| Alles zichtbaar naast notch en toetsenbord | Geslaagd voor de veilige zones, het toetsenbord is niet getest | Nog te doen |
| Foto uit de galerij, alleen zichtbaar voor je groepen | Geslaagd | Nog te doen |
| Foto maken met de camera | Gedeeltelijk: de camera zelf werkt niet in deze tests | Nog te doen |
| Locatie bij een foto | Geslaagd | **Geslaagd** |
| Groep joinen met een QR-code | Gedeeltelijk: scannen kan niet in deze tests | Nog te doen |
| Melding zonder internet, je formulier blijft staan | Geslaagd | Nog te doen |
| Gebruikersnaam wijzigen | Geslaagd | Nog te doen |
| Account verwijderen | Geslaagd, in de echte database alleen met een leeg account | Nog te doen |
| Privacyverklaring | Geslaagd | Nog te doen |
| Verplicht akkoord bij registreren | Geslaagd | Nog te doen |
| Weergave in zwart-wit | Geslaagd, behalve grote letters: die kan een browser niet nabootsen | Nog te doen |
| Nederlands, Frans en Engels | Geslaagd. Franse en Engelse teksten zijn nog niet nagelezen door iemand die de taal goed kent | Nog te doen |
| Profielfoto | Geslaagd, behalve de camera zelf | Nog te doen |
| Banner voor je groep | Geslaagd met een nagebootste server en een lokale database. In de echte database pas te testen na migratie 008 | Nog te doen |
| Code en labels volgens de schoolregels | Geslaagd | Nog te doen (TalkBack) |

**Nog te doen:** de open tests op een gsm en de gebruikerstest.

**Niet in deze versie:** pushmeldingen, publicatie in de stores, ratings bewaren zonder internet, e-mail of wachtwoord wijzigen, en iOS.

## Zelf installeren

### Vereisten

- Node.js 22 of hoger, met npm
- Een eigen Supabase-project
- Voor de native app: een Android-gsm of een Android-emulator (Android 7 of hoger), en een Expo-account om een build te maken

### Installatie

```sh
git clone https://github.com/Loicbruyninckx/Mobile_Applications.git
cd Mobile_Applications
git checkout opdracht-2-native
npm install
```

Maak in de hoofdmap een bestand `.env` met deze twee variabelen. De waarden staan in je Supabase-project. Gebruik de publieke `anon`-sleutel, nooit de `service_role`-sleutel.

```sh
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

`.env` staat niet in git. Herstart Expo als je het bestand wijzigt.

### Database

Voer in de SQL Editor van Supabase de bestanden uit `supabase/migrations/` uit, één voor één en in deze volgorde:

| Bestand | Wat het doet |
| --- | --- |
| `001_init.sql` | Tabellen, toegangsregels en de opslag voor foto's. Alleen op een lege database, één keer |
| `002_photo_privacy.sql` | Een foto is alleen zichtbaar voor wie de rating of het profiel mag zien |
| `003_rating_location.sql` | De locatie bij een rating |
| `004_delete_account.sql` | De functie om je account te verwijderen |
| `005_delete_account_lock.sql` | Vervangt de functie uit 004, zodat een groep niet verdwijnt als twee leden tegelijk hun account verwijderen |
| `006_username_taken.sql` | Zegt of een gebruikersnaam bezet is, voor de juiste melding na een mislukte registratie |
| `008_group_banner.sql` | Alleen leden zien de banner van een groep, alleen de maker beheert hem. Krijgt een groep een andere maker, dan wordt de banner leeg |

Nummer 007 hoort bij een andere branch en is hier niet nodig. 002 tot 008 mag je opnieuw uitvoeren. **Voer je 004 opnieuw uit, voer dan daarna ook 005 opnieuw uit**, anders staat de oude functie terug.

`supabase/seed.sql` is alleen nodig voor de Cypress-tests. Het maakt een testbier, een testcafé en de groep "Testgroep" (code `TEST01`). Maak eerst de accounts `test1@test.be` en `test2@test.be` aan in Supabase bij Authentication, anders stopt het script.

## Starten

**Op web**, daarna te openen op http://localhost:8081:

```sh
npm run web
```

**Op Android, met de development build.** De app gebruikt native onderdelen, dus Expo Go volstaat niet.

1. Maak een build en installeer die op je gsm of emulator. **Heb je al een build van vóór de talen, maak dan een nieuwe:** `expo-localization` bevat native code, en zonder die code start de app niet.

   ```sh
   npx eas-cli build --platform android --profile development
   ```

   Het project is gekoppeld aan het Expo-account van Loïc. Met een ander account moet je eerst `owner` en `extra.eas.projectId` in `app.json` vervangen door die van jezelf.

2. Start de server en open de app:

   ```sh
   npm run start -- --dev-client
   ```

   Zitten je gsm en computer niet op hetzelfde netwerk, gebruik dan `npm run tunnel -- --dev-client`.

**De preview-build** (een `.apk` die zonder computer werkt) maak je met `npx eas-cli build --platform android --profile preview`. Zet de twee variabelen uit `.env` dan ook op expo.dev, bij de omgeving `preview`.

**De basiscomponenten bekijken** kan in Storybook met `npm run storybook`. Bovenaan kies je de weergave en de taal.

**Een tekst wijzigen of toevoegen** doe je in de drie bestanden van `src/i18n/`. Ontbreekt een sleutel in een taal, dan faalt `npm run test:unit`. De vertalingen lopen via `i18next` en `react-i18next`.

## Tests

| Commando | Wat het test |
| --- | --- |
| `npm run test:unit` | Unit tests met Vitest |
| `node --test tests/*.test.mjs` | De oudere tests van services en componenten |
| `npm run cypress:run` | Alle Cypress-tests in de browser |
| `npm run cypress:open` | Cypress met een venster, om één test te kiezen |
| `npx tsc --noEmit` | De types. De fouten TS2307 in `*.stories.tsx` zijn bekend |

Voor Cypress:

1. Voer `supabase/seed.sql` uit, zie [Database](#database). Zet e-mailbevestiging uit in Supabase, anders faalt de registratietest.
2. Kopieer `cypress.env.example.json` naar `cypress.env.json` en vul de gegevens van de twee testaccounts in. Dat bestand staat niet in git.
3. Start `npm run web` en laat het draaien. Start Cypress in een tweede terminal.

Een deel van de Cypress-tests schrijft in de database uit je `.env` en ruimt daarna op. Gebruik dus alleen testaccounts.

De resultaten staan in `.adf/work-items/bierapp-native/test-results.md`.

## Mappenstructuur

| Map | Inhoud |
| --- | --- |
| `app/` | Schermen en navigatie. `app/(app)/` is het deel na het inloggen |
| `src/components/primitives/` | Basiscomponenten, met Storybook-stories |
| `src/components/` | Componenten opgebouwd uit de basiscomponenten |
| `src/services/` | Alle aanvragen naar Supabase, en camera, locatie en netwerk |
| `src/i18n/` | De vertalingen: `nl.json`, `fr.json` en `en.json` |
| `src/state/`, `src/hooks/`, `src/types/`, `src/utils/`, `src/theme/` | Login, hooks, types, hulpfuncties, kleuren en fonts |
| `supabase/` | Migraties en testdata |
| `tests/`, `cypress/` | Unit tests en tests in de browser |
| `public/` | Iconen en bestanden voor de PWA |
| `.adf/` | Documenten van het Augmented Delivery Framework |

## Werken met het Augmented Delivery Framework

De native app is gebouwd met AI-agents volgens het Augmented Delivery Framework (ADF) v1.3, uit de gastlezing. Elke rol schrijft een document dat de volgende rol gebruikt. Er is **één rol per chat**. Start een rol in Claude Code met `claude --agent <naam>`.

| # | Rol | Taak |
| --- | --- | --- |
| 1 | `adf-context` | De projectcontext bijhouden |
| 2 | `adf-analysis` | Wensen omzetten in requirements |
| 3 | `adf-architecture` | Technische keuzes vastleggen |
| 4 | `adf-story-writer` | Kleine, testbare stories schrijven |
| 5 | `adf-designer` | De schermen ontwerpen |
| 6 | `adf-development` | Bouwen |
| 7 | `adf-code-reviewer` | De code nakijken |
| 8 | `adf-testing` | Testen |
| 9 | `adf-documenter` | Documenteren |

- `adf-designer` zit niet in het framework. Die rol voegde ik zelf toe, zodat het ontwerp vastligt voor het bouwen.
- De rollen staan in `.github/agents/`, de startbestanden voor Claude Code in `.claude/agents/`.
- De documenten staan in `.adf/`, die van de native app in `.adf/work-items/bierapp-native/`.
- Jira en Confluence gebruik ik niet. De invoer gebeurt met de hand.

## Bekende beperkingen

**Nog niet bewezen**

- **Op een gsm is alleen de locatie bij een foto getest** (OnePlus Nord 3 5G, Android 16). Of de camera, het scannen, ingelogd blijven, het toetsenbord, vliegtuigmodus en TalkBack op Android goed werken, is nog niet nagekeken.
- Een account met foto's, ratings en groepen verwijderen is nog niet getest in de echte database.

**In de app**

- Je hebt internet nodig om ratings te zien en te posten. De app bewaart ze niet zonder internet.
- Je formulier blijft staan na een fout, maar niet als je de app afsluit. Op Toevoegen gaat het ook verloren als je de privacyverklaring opent.
- Een geposte rating, foto of locatie kan je in de app niet aanpassen of apart verwijderen.
- Op een heel trage verbinding kan posten of het laden van je groepen lang blijven draaien, want daar is geen tijdslimiet.
- Zonder internet starten met een verlopen login duurt ongeveer 25 seconden. Daarna zie je het loginscherm, tot de verbinding terug is.
- Je profielfoto en een banner kan je niet bijsnijden. De app toont het midden van de foto.
- Valt het netwerk stil terwijl je een profielfoto of banner bewaart, dan kan het enkele minuten duren voor je een volgende foto kan bewaren of je account kan verwijderen.
- Uitloggen op één toestel logt je ook uit op je andere toestellen.
- Typ je een café terwijl je rating gepost wordt, dan gaat die tekst verloren.
- Enkele meldingen zijn onduidelijk of blijven te lang staan. Zo staat er "Groep niet gevonden" als een groep door een fout niet geladen is.
- Een schermlezer leest niet elke foutmelding vanzelf voor, zoals "Er ging iets mis" als een scherm niet laadt.
- De weergave en de taal staan op het toestel en niet in je account. Op een ander toestel kies je ze dus opnieuw.
- De weergave kan je alleen wijzigen als je ingelogd bent. Ze geldt daarna ook op het loginscherm.
- Zwart-wit geldt niet voor vensters van Android zelf, zoals het toetsenbord en toestemmingsvragen, en niet voor schuifbalken in de browser.
- Vensters van Android, zoals toestemmingsvragen, volgen de taal van je gsm en niet die van de app.
- De naam en de beschrijving bij het installeren van de PWA (`manifest.json`) zijn alleen in het Nederlands.
- Reviews en namen van bieren, cafés en groepen worden niet vertaald. Een plaatsnaam bij een foto staat in de taal van het toestel dat ze opzocht.
- Bij heel grote letters kan een lang woord in het midden breken. Het wordt niet afgekapt.

**Privacy en beveiliging**

- Alleen de app controleert het vinkje bij de privacyverklaring, niet de server. Wie registreert via de live PWA of met een eigen aanvraag, ziet het vakje niet.
- Een groepscode vervalt niet, en er is geen eigen limiet op het raden van codes.
- Een link naar een foto blijft tot 1 uur werken, ook voor wie intussen geen toegang meer heeft.
- Verwijder je je account terwijl er nog een foto geüpload wordt, dan kan dat bestand in de opslag achterblijven. Andere gebruikers zien het niet.
- Mislukt het bewaren of opruimen van een profielfoto of banner, dan kan een los bestand achterblijven tot je je account verwijdert. Alleen jij kan het openen.
- De database beperkt de grootte en het type van foto's niet. De app verkleint ze wel eerst.
- Met een eigen aanvraag buiten de app om kan een gebruiker zijn profiel rechtstreeks verwijderen. Zijn groepen verdwijnen dan ook voor de andere leden.
- `npm audit` meldt 57 kwetsbaarheden in pakketten (24 december 2026). De kritieke zitten in ontwikkel- en bouwtools. Draai Storybook daarom niet op een openbaar netwerk.

# Bierapp

Bierapp is een app voor studenten die met vrienden op café gaan. Je geeft de speciaalbieren die je drinkt een score en ziet in je vriendengroepen wat anderen lekker vonden, en waar.

- **Live PWA (opdracht 1):** https://bierapp-loic.vercel.app
- **Android-app (opdracht 2, versie 2.0.0):** [INVULLEN: link naar de Android-build]

De app is gemaakt met Expo, React Native, TypeScript en Supabase. De PWA en de Android-app gebruiken dezelfde code en dezelfde database. De camera om foto's te maken en het scannen van QR-codes werken alleen in de Android-app.

## Eisen van de opdracht

| # | Eis | Hoe ingevuld | Waar je het ziet | Nog open |
| --- | --- | --- | --- | --- |
| 1 | Werkende app | Een Android-app, en dezelfde app als PWA | [Installeren](#installeren), [Starten](#starten), [Tests](#tests-uitvoeren) | De link naar de nieuwe Android-build |
| 2 | Inloggen met een account uit de README | Een testaccount met een groep en ratings | [Testaccount](#testaccount) | De login nakijken in de nieuwe build |
| 3 | `.adf` en agents in git | Features, ontwikkeling en tests staan elk in een document. De 9 agents staan in `.github/agents/` en `.claude/agents/` | [Features](.adf/work-items/bierapp-native/stories.md), [ontwikkeling](.adf/work-items/bierapp-native/development-summary.md), [tests](.adf/work-items/bierapp-native/test-results.md), [uitleg](#gebouwd-met-adf-en-ai-agents) | Niets |
| 4 | Minstens 1 native functie | Camera, locatie en QR-codes scannen. De app start ook in de taal van je gsm | [Native functies testen](#native-functies-testen) | Niets |
| 5 | Consistente UX en UI | Eén set basiscomponenten, kleuren uit één bestand, drie weergaven en drie talen | [Basiscomponenten](src/components/primitives/), [kleuren](src/theme/colors.ts), [ontwerp](.adf/work-items/bierapp-native/design.md) | Kleine punten, zie [de controle van de eisen](.adf/work-items/bierapp-native/test-results.md#de-zes-eisen-van-de-opdracht) |
| 6 | Scherm voor instellingen en profiel | *Instellingen*: naam, profielfoto, weergave, taal en uitleg. *Profiel*: ook uitloggen en je account verwijderen | Tik op *Profiel* en dan op het tandwiel. Zie [Functies](#functies) | Niets |

## Installeren

### De Android-app op je gsm

1. Open op je Android-gsm de link hierboven en download het `.apk`-bestand.
2. Open het bestand. Sta apps uit deze bron toe als Android dat vraagt.
3. Open Bierapp en log in met het [testaccount](#testaccount).

De app staat niet in de Play Store. Een iOS-versie is er niet.

> **Een nieuwe build is nodig** om deze versie op een gsm te zien. Een oudere build toont de laatste functies niet.

### Het project op je computer

Je hebt nodig: Node.js 22 of hoger met npm, en een Supabase-project. Voor Android ook een gsm of emulator met Android 7 of hoger, en een Expo-account.

```sh
git clone https://github.com/Loicbruyninckx/Mobile_Applications.git
cd Mobile_Applications
npm install
```

Maak in de hoofdmap een bestand `.env`. De waarden staan in je Supabase-project. Gebruik de publieke `anon`-sleutel, nooit de `service_role`-sleutel.

```sh
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

`.env` staat niet in git. Herstart Expo als je het bestand wijzigt.

### Database

Voer de bestanden uit `supabase/migrations/` uit in de SQL Editor van Supabase, één voor één en in deze volgorde.

| Bestand | Wat het doet | In de database van Bierapp |
| --- | --- | --- |
| `001_init.sql` | Tabellen, toegangsregels en opslag voor foto's. Alleen op een lege database, één keer | Uitgevoerd |
| `002_photo_privacy.sql` | Een foto is alleen zichtbaar voor wie de rating of het profiel mag zien | Uitgevoerd |
| `003_rating_location.sql` | De locatie bij een rating | Uitgevoerd |
| `004_delete_account.sql` | Je account verwijderen | Uitgevoerd |
| `005_delete_account_lock.sql` | Een groep verdwijnt niet als twee leden tegelijk hun account verwijderen | Niet zeker, opnieuw uitvoeren mag |
| `006_username_taken.sql` | De juiste melding als een gebruikersnaam bezet is | Uitgevoerd |
| `007_fix_cafe_cities.sql` | Herstelt de stad van 18 cafés uit een eerdere versie van de cafélijst. Op een nieuwe database doet het niets | Uitgevoerd |
| `008_group_banner.sql` | Alleen leden zien de banner van een groep, alleen de maker beheert hem | Uitgevoerd |
| `009_likes.sql` | Likes bij ratings, met de rechten erbij | Uitgevoerd |

- Zonder 008 ziet alleen de maker zijn banner. Zonder 009 zijn er geen hartjes en werkt de rest, maar de uitleg noemt het hartje dan wel al.
- Het [testaccount](#testaccount) bestaat alleen in de database van Bierapp. Maak in een eigen database zelf een account via de app.
- 002 tot 009 mag je opnieuw uitvoeren. Voer je 004 opnieuw uit, voer dan daarna ook 005 opnieuw uit.
- **Testdata:** `seed-bieren.sql`, `seed-cafes-1.sql` en `seed-cafes-2.sql` in `supabase/` voegen Belgische bieren en cafés toe. `seed.sql` is alleen voor de Cypress-tests.

## Starten

**In de browser**, daarna te openen op http://localhost:8081:

```sh
npm run web
```

**Op Android** met een development build. Expo Go volstaat niet, want de app gebruikt eigen native onderdelen.

1. Maak de build en installeer hem op je gsm of emulator:

   ```sh
   npx eas-cli build --platform android --profile development
   ```

2. Start de server en open de app:

   ```sh
   npm run start -- --dev-client
   ```

   Zitten je gsm en computer niet op hetzelfde netwerk, gebruik dan `npm run tunnel -- --dev-client`.

**Een `.apk` die zonder computer werkt** maak je met `npx eas-cli build --platform android --profile preview`. Zet de twee variabelen uit `.env` dan ook op expo.dev, bij de omgeving `preview`.

Het project hangt aan het Expo-account van Loïc. Gebruik je een ander account, vervang dan `owner` en `extra.eas.projectId` in `app.json`.

## Testaccount

Dit account werkt op de live PWA en in de Android-app:

| | |
| --- | --- |
| E-mail | `loic@test.be` |
| Wachtwoord | `Loic1234!` |

Het account zit in een groep met een paar ratings, zodat de feed meteen gevuld is. De toppers en de hotspot van de week zie je pas als een bier of café de laatste 7 dagen minstens 2 ratings kreeg. Je kan ook zelf een account maken via *Maak een account*.

> **Verwijder het testaccount niet.** "Account verwijderen" is definitief en geldt ook voor de live PWA. Wil je die functie testen, maak dan eerst een eigen account.

## Functies

| Scherm | Wat je er doet |
| --- | --- |
| **Inloggen en registreren** | Inloggen of een account maken, met akkoord voor de privacyverklaring. Je kiest er ook je taal |
| **Uitleg** | Een korte uitleg van de app en de symbolen. Ze komt één keer per account en je kan ze overslaan |
| **Home** | Wie nu actief is, je week in cijfers, de toppers en de hotspot van de week. Daaronder de ratings van al je groepen, die je per periode kan kiezen: altijd, dag, week, maand of jaar |
| **Bier raten** | Een bier zoeken of toevoegen, met een score van 1 tot 5. Een review, café, foto en locatie zijn niet verplicht. Je kiest met welke groepen je deelt. Daarna opent Home en is het formulier leeg |
| **Rating** | Een tik op een rating toont de grote foto, de volledige review, de score, het café en de likes |
| **Café** | Een tik op de hotspot toont het café, met het gemiddelde en de ratings van je groepen |
| **Topper van de week** | Een tik op een topper toont wie in je groepen het bier de laatste 7 dagen ratete, en met welke score |
| **Ratings** | Al je eigen ratings. Je kan zoeken en sorteren op score of datum |
| **Groepen** | Een groep maken, of lid worden met een code of een QR-code (scannen kan alleen op Android) |
| **Een groep** | De code, de QR-code, de leden en alle ratings van die groep. Met *Toevoegen* klappen de code en de QR-code open. Een tik op het aantal leden toont wie lid is. De maker wijzigt de banner met het potlood |
| **Profiel** | Je naam en profielfoto wijzigen, de privacyverklaring lezen, uitloggen of je account verwijderen |
| **Instellingen** | Via het tandwiel op Profiel: je naam, profielfoto, weergave en taal wijzigen, en de uitleg opnieuw openen |

**Op meer dan één scherm**

- **Likes:** een hartje met het aantal, in de feeds en bij een rating. Eén like per persoon, en je kan hem weghalen. Een tik op het aantal toont wie de rating leuk vindt.
- **Lange reviews** zijn ingeklapt tot 3 regels, met "Meer tonen" en "Minder tonen".
- **Lange lijsten** komen per 20 ratings, met "Meer laden".
- **Zonder internet** zie je een melding, en blijft je formulier ingevuld als het posten mislukt.
- **Privacy:** een rating zie alleen jij, en de groepen waarmee je ze deelt. De database dwingt dat af.

## Native functies testen

Doe dit in de Android-app.

Android onthoudt je antwoord op een vraag om toestemming. Wil je opnieuw beginnen, open dan de app-info van Bierapp in Android en zet de toestemming terug.

### 1. Camera en foto

| Stap | Verwacht resultaat |
| --- | --- |
| 1. Tik op *Bier raten* en dan op *Maak foto* | Android vraagt toestemming voor de camera |
| 2. Weiger | "Geen toegang tot je camera. Kies een foto uit je galerij of post zonder foto." |
| 3. Tik weer op *Maak foto* en weiger nog eens | Dezelfde uitleg, nu met de knop *Open instellingen* |
| 4. Tik op *Open instellingen*, sta de camera toe en ga terug naar het formulier | Android opent de instellingen van Bierapp. Sloot Android de app af, vul het formulier dan opnieuw in |
| 5. Tik op *Maak foto* en neem een foto | Je ziet een voorbeeld van je foto |
| 6. Tik op *Kies uit galerij* en kies een andere foto | De nieuwe foto vervangt de vorige. De app vraagt geen toegang tot al je foto's |
| 7. Kies een bier en een score, en tik op *Post rating* | Home opent met "Rating opgeslagen!". Deelde je met een groep, dan staat je foto in de feed |

De camera werkt ook voor je profielfoto (Profiel) en voor de banner van een groep die je zelf maakte.

### 2. Locatie

| Stap | Verwacht resultaat |
| --- | --- |
| 1. Voeg bij *Bier raten* een foto toe | Onder de foto staat "Je groep ziet waar je bent.", met de knop *Locatie toevoegen* |
| 2. Tik op *Locatie toevoegen* en weiger | "Geen toegang tot je locatie." Je kan gewoon posten zonder locatie |
| 3. Sta de locatie toe in de instellingen van Android en kies opnieuw een foto | De app haalt je locatie vanzelf op en toont de plaatsnaam, of "Locatie toegevoegd" |
| 4. Tik op *Verwijder locatie* | "Geen locatie bij deze foto." |
| 5. Kies opnieuw een foto, wacht op de locatie en post de rating in een groep | De rating in de feed toont de plaats |
| 6. Tik op *Open in kaart* | De plek opent in de kaartapp of de browser |

Staat de toestemming al aan, dan begin je bij stap 3.

### 3. Instellingen: taal en weergave

| Stap | Verwacht resultaat |
| --- | --- |
| 1. Zet je gsm in het Frans of het Engels en open de app voor het eerst | De app start in de taal van je gsm. Een andere taal dan Nederlands, Frans of Engels geeft Engels |
| 2. Log in, tik op *Profiel* en dan op het tandwiel | Instellingen opent |
| 3. Kies een andere taal | Alle tekst van de app wisselt meteen, ook de tabbalk |
| 4. Kies *Zwart op wit* en daarna *Wit op zwart* | De kleuren wisselen meteen. Foto's blijven in kleur |
| 5. Sluit de app en open ze opnieuw | Je taal en weergave zijn bewaard, ook als je uitlogt |

Voor deze functie vraagt de app geen toestemming.

### 4. QR-code scannen

Je hebt een tweede scherm nodig, bijvoorbeeld een browser met een ander account.

Stond je de camera al toe, bijvoorbeeld bij de cameratest, dan zie je na stap 2 meteen het camerabeeld. Ga dan verder met stap 5. Wil je de vraag toch zien, zet de toestemming dan eerst terug.

| Stap | Verwacht resultaat |
| --- | --- |
| 1. Open op het tweede scherm een groep waar je op je gsm nog geen lid van bent, en tik op *Toevoegen* naast de titel | De groepscode en de QR-code klappen open |
| 2. Tik op je gsm op *Groepen* en dan op *Scan QR-code* | Android vraagt toestemming voor de camera |
| 3. Weiger | "Geen toegang tot je camera", met de knoppen *Code intypen* en *Camera toestaan* |
| 4. Tik op *Camera toestaan* en sta de camera toe | Je ziet het camerabeeld. Weiger je nog eens, dan zegt de app dat je de camera in de instellingen moet toestaan. Open de scanner daarna opnieuw |
| 5. Richt op een QR-code die niet van Bierapp is | "Geen QR-code van Bierapp". Tik op *Opnieuw scannen* |
| 6. Richt op de QR-code van de groep | "Code herkend", met de code en de vraag of je lid wil worden |
| 7. Tik op *Join groep* | Je bent lid en de groep staat in je lijst |

## Tests uitvoeren

| Commando | Wat het test |
| --- | --- |
| `npm run test:unit` | Unit tests met Vitest |
| `node --test tests/*.test.mjs` | De oudere tests van services en componenten |
| `npm run cypress:run` | Alle Cypress-tests in de browser |
| `npm run cypress:open` | Cypress met een venster, om één test te kiezen |
| `npx tsc --noEmit` | De types. De fouten TS2307 in `*.stories.tsx` zijn bekend |
| `npx expo export -p web` | Of de webversie gebouwd kan worden |

Voor Cypress:

1. Maak in Supabase bij Authentication de accounts `test1@test.be` en `test2@test.be`. Zet e-mailbevestiging uit.
2. Voer `supabase/seed.sql` uit. Dat maakt een testbier, een testcafé en de groep "Testgroep".
3. Kopieer `cypress.env.example.json` naar `cypress.env.json` en vul de gegevens van de twee accounts in. Dat bestand staat niet in git.
4. Start `npm run web` en laat het draaien. Start Cypress in een tweede terminal.

Een deel van de tests schrijft in de database uit je `.env` en ruimt daarna op. Gebruik dus alleen testaccounts. Tests die 008 of 009 nodig hebben, slaan zichzelf over zolang die niet uitgevoerd zijn.

**Resultaten**

- **Automatisch:** zie [test-results.md](.adf/work-items/bierapp-native/test-results.md).
- **Op een gsm:** Loïc testte de app zelf op een OnePlus Nord 3 5G (Android 16) en op twee Samsungs en een Nokia (modellen niet genoteerd). Op 29 december 2026 meldde Loïc alle tests uit [gsm-tests.md](.adf/work-items/bierapp-native/gsm-tests.md) als in orde. Wat er per test te zien was en met welke build, is niet genoteerd.

## Idee en doelgroep

**Probleem.** Studenten proeven op café veel speciaalbieren, maar vergeten welke ze lekker vonden. Samen een café kiezen wordt een lange discussie in de groepschat.

**Doelgroep.** Studenten van 18 tot 25 jaar die in vriendengroepen op café gaan:

- *de bierliefhebber* wil alles bijhouden en zijn persoonlijke top zien;
- *de groepsplanner* wil weten waar de groep naartoe gaat.

Ze gebruiken de app op café, met de gsm in één hand en vaak een slechte verbinding. Daarom gaat raten snel en zijn de knoppen groot.

**Verschil met de concurrenten.** Untappd is een publiek netwerk voor bierfanaten, met veel functies en veel vreemden. Een notities-app deel je niet met vrienden en kan je niet sorteren. Bierapp is privé en draait rond je eigen vriendengroep en jullie cafés.

## Mappen

| Map | Inhoud |
| --- | --- |
| `app/` | Schermen en navigatie. `app/(app)/` is het deel na het inloggen |
| `src/components/primitives/` | Basiscomponenten, te bekijken met `npm run storybook` |
| `src/components/` | Componenten opgebouwd uit de basiscomponenten |
| `src/services/` | Alle aanvragen naar Supabase, en camera, locatie en netwerk |
| `src/i18n/` | De teksten in het Nederlands, Frans en Engels |
| `src/state/`, `src/hooks/`, `src/types/`, `src/utils/`, `src/theme/` | Stores, hooks, types, hulpfuncties, kleuren en fonts |
| `supabase/` | Migraties en testdata |
| `tests/`, `cypress/` | Unit tests en tests in de browser |
| `public/` | Iconen en bestanden voor de PWA |
| `.adf/`, `.github/agents/`, `.claude/agents/` | Documenten en agents van het ADF |

## Gebouwd met ADF en AI-agents

De native app is gebouwd met AI-agents volgens het Augmented Delivery Framework (ADF) v1.3, uit de gastlezing. Elke rol schrijft een document dat de volgende rol gebruikt.

| # | Agent | Taak | Document |
| --- | --- | --- | --- |
| 1 | `adf-context` | De projectcontext bijhouden | [project-context.md](.adf/project-context.md) |
| 2 | `adf-analysis` | Wensen omzetten in requirements | [analysis.md](.adf/work-items/bierapp-native/analysis.md) |
| 3 | `adf-architecture` | Technische keuzes vastleggen | [architecture.md](.adf/architecture/architecture.md) en ADR's |
| 4 | `adf-story-writer` | Features beschrijven in kleine, testbare stories | [stories.md](.adf/work-items/bierapp-native/stories.md) en [tracker](.adf/work-items/bierapp-native/story-execution-tracker.md) |
| 5 | `adf-designer` | De schermen ontwerpen. Deze rol voegde ik zelf toe | [design.md](.adf/work-items/bierapp-native/design.md) |
| 6 | `adf-development` | Bouwen | [development-summary.md](.adf/work-items/bierapp-native/development-summary.md) |
| 7 | `adf-code-reviewer` | De code nakijken | [code-review.md](.adf/work-items/bierapp-native/code-review.md) |
| 8 | `adf-testing` | Testen | [test-results.md](.adf/work-items/bierapp-native/test-results.md) |
| 9 | `adf-documenter` | Documenteren | [documentation.md](.adf/work-items/bierapp-native/documentation.md) |

- Start een rol in Claude Code met `claude --agent <naam>`.
- De rollen staan in `.github/agents/`, de startbestanden voor Claude Code in `.claude/agents/`.
- Jira en Confluence gebruik ik niet. De invoer gebeurt met de hand.

## Bekende beperkingen

**Nog niet bewezen**

- Een account met foto's, ratings en groepen verwijderen is nog niet automatisch getest in de echte database. Wel met de hand: Loïc meldde die tests als in orde (test 51 tot 54 in [test-results.md](.adf/work-items/bierapp-native/test-results.md) en test 95 in [gsm-tests.md](.adf/work-items/bierapp-native/gsm-tests.md)).
- De Franse en Engelse teksten zijn nog niet nagelezen door iemand die de taal goed kent.

**In de app**

- Je hebt internet nodig om ratings te zien en te posten. De app bewaart ze niet zonder internet.
- Je formulier gaat verloren als je de app afsluit.
- Een geposte rating, foto of locatie kan je niet aanpassen of apart verwijderen.
- Er zijn geen meldingen, ook niet bij een like. Nieuwe ratings en likes zie je pas na het vernieuwen.
- Trekken om te vernieuwen kan alleen op Home. De andere schermen laden opnieuw als je ze opent.
- Mislukt het vernieuwen door een fout van de server, dan blijven de oude gegevens staan zonder melding.
- Je kan een groep in de app niet verlaten of verwijderen.
- Op een heel trage verbinding kan posten of laden lang blijven draaien.
- Zonder internet starten met een verlopen login duurt ongeveer 25 seconden. Daarna zie je het loginscherm, tot de verbinding terug is.
- Uitloggen op één toestel logt je ook uit op je andere toestellen.
- Je profielfoto en een banner kan je niet bijsnijden.
- De weergave en de taal staan op je toestel en niet in je account.
- Vensters van Android zelf volgen de taal en de kleuren van je gsm.
- Reviews en namen van bieren, cafés en groepen worden niet vertaald.
- Een schermlezer leest niet elke foutmelding vanzelf voor.

**Privacy en beveiliging**

- Alleen de app controleert het vinkje bij de privacyverklaring, niet de server.
- Een groepscode vervalt niet, en er is geen eigen limiet op het raden van codes.
- Een link naar een foto blijft tot 1 uur werken, ook voor wie intussen geen toegang meer heeft.
- Mislukt het bewaren of opruimen van een foto, dan kan een los bestand achterblijven. Andere gebruikers zien het niet.
- De database beperkt de grootte en het type van foto's niet. De app verkleint ze wel eerst.
- Met een eigen aanvraag buiten de app om kan een gebruiker zijn profiel rechtstreeks verwijderen. Zijn groepen verdwijnen dan ook voor de andere leden.
- `npm audit` meldde op 24 december 2026 kwetsbaarheden in pakketten. De kritieke zitten in ontwikkel- en bouwtools. Draai Storybook daarom niet op een openbaar netwerk.

## Roadmap

- **Opdracht 1, de PWA (1.0.0):** live.
- **Opdracht 2, de native app (2.0.0):** gebouwd. De webversie staat op `main`, de nieuwe Android-build volgt nog. Wat er nieuw is, staat in [CHANGELOG.md](CHANGELOG.md). Alle stories staan in de [tracker](.adf/work-items/bierapp-native/story-execution-tracker.md) op `Done`. Story_028 en Story_029 zijn achteraf nagekeken door `adf-code-reviewer` op 29 december 2026: geslaagd met opmerkingen, 8 kleine punten, waarvan 7 open (N79 tot N85).
- **Gebruikerstest:** testers gebruikten de app op 28 december 2026, hun feedback is verwerkt (Story_018 tot Story_027), en op 29 december testten ze de aangepaste versie opnieuw.
- **Niet in deze versie:** pushmeldingen, publicatie in de stores, ratings bewaren zonder internet, e-mail of wachtwoord wijzigen, en iOS.

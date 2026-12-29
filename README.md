# Bierapp

Bierapp is een app voor studenten die met vrienden op café gaan. Je geeft de speciaalbieren die je drinkt een score en ziet in je vriendengroepen wat anderen lekker vonden, en waar.

- **Live PWA (opdracht 1):** https://bierapp-loic.vercel.app
- **Android-app (opdracht 2, versie 2.0.0):** https://expo.dev/accounts/loicbruyninckx/projects/bierapp/builds/bb988d12-3cbb-490e-a7f7-90ec262e5579

De app is gemaakt met Expo, React Native, TypeScript en Supabase. De PWA en de Android-app gebruiken dezelfde code en dezelfde database. De camera om foto's te maken en het scannen van QR-codes werken alleen in de Android-app.

## Eisen van de opdracht

| # | Eis | Hoe ingevuld | Waar je het ziet | Nog open |
| --- | --- | --- | --- |----------|
| 1 | Werkende app | Een Android-app, en dezelfde app als PWA | [Installeren](#installeren), [Starten](#starten), [Tests](#tests-uitvoeren) | Niets    |
| 2 | Inloggen met een account uit de README | Een testaccount met een groep en ratings | [Testaccount](#testaccount) | Niets    |
| 3 | `.adf` en agents in git | Features, ontwikkeling en tests staan elk in een document. De 9 agents staan in `.github/agents/` en `.claude/agents/` | [Features](.adf/work-items/bierapp-native/stories.md), [ontwikkeling](.adf/work-items/bierapp-native/development-summary.md), [tests](.adf/work-items/bierapp-native/test-results.md), [uitleg](#gebouwd-met-adf-en-ai-agents) | Niets    |
| 4 | Minstens 1 native functie | Camera, locatie en QR-codes scannen. De app start ook in de taal van je gsm | [Native functies testen](#native-functies-testen) | Niets    |
| 5 | Consistente UX en UI | Eén set basiscomponenten, kleuren uit één bestand, drie weergaven en drie talen | [Basiscomponenten](src/components/primitives/), [kleuren](src/theme/colors.ts), [ontwerp](.adf/work-items/bierapp-native/design.md) | niets        |
| 6 | Scherm voor instellingen en profiel | *Instellingen*: naam, profielfoto, weergave, taal en uitleg. *Profiel*: ook uitloggen en je account verwijderen | Tik op *Profiel* en dan op het tandwiel. Zie [Functies](#functies) | Niets    |

## Installeren

### De Android-app op je gsm

1. Open op je Android-gsm de link hierboven en download het `.apk`-bestand.
2. Open het bestand. Sta apps uit deze bron toe als Android dat vraagt.
3. Open Bierapp en log in met het [testaccount](#testaccount).

Een iOS-versie is er niet.

## Testaccount

Je kan zelf een account aanmaken, hieronder vind je al 3 testaccounts met een groep en ratings. 


| |                               |
| --- |-------------------------------|
| E-mail | `loic.bruyninckx@voorbeeld.be` |
| Wachtwoord | `Loic1234!`                   |
| E-mail | `demi.caluwaert@voorbeeld.be` |
| Wachtwoord | `Demi1234!`                   |
| E-mail | `koen.wouters@voorbeeld.be`   |
| Wachtwoord | `Koen1234!`                   |

Loïc is de eigenaar van 3 groepen. en heeft zelf al een aantal ratings gepost. Demi is lid van deze 3 groepen, en heeft een aantal ratings gepost. Koen is geen lid van geen enkele groep, en heeft nog geen ratings gepost.

> **Het verwijderen van een account is definitief. **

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


**Resultaten**

- **Automatisch:** zie [test-results.md](.adf/work-items/bierapp-native/test-results.md).
- **Op een gsm:** Loïc testte de app zelf op een OnePlus Nord 3 5G (Android 16) en op twee Samsungs en een Nokia.

## Idee en doelgroep

**Probleem.** Studenten proeven op café veel speciaalbieren, maar vergeten welke ze lekker vonden. Samen een café kiezen wordt een lange discussie in de groepschat.

**Doelgroep.** Studenten van 18 tot 25 jaar die in vriendengroepen op café gaan:

- *de bierliefhebber* wil alles bijhouden en zijn persoonlijke top zien;
- *de groepsplanner* wil weten waar de groep naartoe gaat.

Ze gebruiken de app op café, met de gsm in één hand en vaak een slechte verbinding. Daarom gaat raten snel en zijn de knoppen groot.

**Verschil met de concurrenten.** Untappd is een publiek netwerk voor bierfanaten, met veel functies en veel vreemden. Een notities-app deel je niet met vrienden en kan je niet sorteren. Bierapp is privé en draait rond je eigen vriendengroep en jullie cafés.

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

## Roadmap

- **Opdracht 1, de PWA (1.0.0):** live.
- **Opdracht 2, de native app (2.0.0):** gebouwd. De webversie staat op `main`, de Android-build is gemaakt op 29 december 2026. Wat er nieuw is, staat in [CHANGELOG.md](CHANGELOG.md). Alle stories staan in de [tracker](.adf/work-items/bierapp-native/story-execution-tracker.md) op `Done`. Story_028 en Story_029 zijn achteraf nagekeken door `adf-code-reviewer` op 29 december 2026: geslaagd met opmerkingen, 8 kleine punten, waarvan 7 open (N79 tot N85).
- **Gebruikerstest:** testers gebruikten de app op 28 december 2026, hun feedback is verwerkt (Story_018 tot Story_027), en op 29 december testten ze de aangepaste versie opnieuw.
- **Niet in deze versie:** pushmeldingen, publicatie in de stores, ratings bewaren zonder internet, e-mail of wachtwoord wijzigen, en iOS.

# Code review: bierapp-native

Noot van 29 december 2026: zinnen als "nog te testen op toestel" en "niets is op een toestel getest" zijn de stand van toen. De meldingen van Loïc staan in `gsm-tests.md`. De oordelen zijn niet gewijzigd.

## Story_001: Ingelogd blijven na een herstart (taak 1)

- **Datum:** 22 december 2026
- **Bekeken:** commit `cad73a0`, vergeleken met de story, `design.md`, `architecture.md`, ADR001 en `CLAUDE.md`
- **Advies:** **geslaagd met opmerkingen**. De story kan naar testing. Niets is op een toestel getest.

### Blokkerend

Geen.

### Niet-blokkerend

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N1 | **Een onleesbare waarde blokkeert inloggen en uitloggen.** `getItem` vangt een leesfout op, maar bewaren en wissen lezen eerst het aantal en stoppen bij dezelfde fout. "Probeer opnieuw" helpt dan nooit: alleen de app-gegevens wissen lost het op. Nagebootst met een leesfout op het aantal. De kans is klein, want SecureStore geeft bij de meeste sleutelproblemen zelf `null` terug | `secureSessionStorage.ts`, regel 68 en 80. Ook de zoeklus in `removeChunksFrom` leest | Behandel een leesfout bij bewaren en wissen als "aantal onbekend" en een onleesbaar stuk als een stuk dat weg moet |
| N2 | **Mislukt uitloggen toont niets.** Zonder internet en met een verlopen token wacht de gebruiker ongeveer 25 seconden. Daarna blijft hij ingelogd zonder melding, want het scherm vangt de fout niet op. `development-summary.md` zegt dat er een foutmelding komt, maar die bereikt het scherm niet. Dit bestond al, maar valt op Android meer op nu de sessie bewaard blijft | `app/(app)/profiel.tsx`, regel 26 | Vang de fout op en toon ze op Profiel. Verbeter ook de zin in de summary |
| N3 | **Meer toestemmingen dan nodig.** Het berekende manifest bevat ook `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` en `SYSTEM_ALERT_WINDOW`. Ze komen niet uit onze eigen lijst | `app.json` | Bekijk bij Story_003 of de galerij zonder de opslagtoestemmingen werkt en blokkeer ze dan. `SYSTEM_ALERT_WINDOW` kan nodig zijn voor de development build |
| N4 | De koppeling met EAS (`projectId`, `owner`, `extra.router`) zit mee in de commit, maar staat niet in de summary | `app.json` | Loïc: kijk na of dit jouw project op expo.dev is. Vermeld het in de summary |
| N5 | Alleen `login.cy.ts` is uitgevoerd. DoD-1 vraagt dat F1 tot F6 op web blijven werken | `cypress/e2e` | Voer bij testing ook `rate-beer.cy.ts` en `join-group.cy.ts` uit |

### Acceptatiecriteria

"Script" is een eigen controle met de echte adapter, Supabase-client en store. SecureStore en het netwerk waren nagebootst.

| Criterium | Oordeel | Bewijs |
| --- | --- | --- |
| AC1 herstart | In orde in de code, nog te testen op toestel | Code gelezen, geen herstart nagebootst |
| AC2 grote sessie | In orde | Script: ruim 10.000 bytes met emoji's identiek terug. Een kortere waarde laat geen oude stukken achter |
| AC3 deel ontbreekt | In orde | Script: een ontbrekend stuk geeft `null`. Zie N1 voor een onleesbare waarde |
| AC4 uitloggen | In orde met internet | Script: geen sleutels meer over. Zie N2 voor zonder internet |
| AC5 offline gestart | In orde, nog te testen op toestel | Script, met de store erbij: loginscherm na 25 s, hersteld ongeveer 65 s nadat het netwerk terug was |
| AC6 web | In orde in de code | De adapter wordt op web niet gebruikt. Cypress niet zelf herhaald, volgens de summary 3 van 3 geslaagd |

### Aandachtspunten uit de opdracht

- **RLS:** niet van toepassing, er is geen databasewijziging.
- **Toestemmingen:** microfoon en achtergrondlocatie worden verwijderd uit het manifest. SecureStore is uitgesloten van de Android-back-up. Zie N3.
- **Foutafhandeling:** Nederlandse meldingen in de adapter. Zie N1 en N2.
- **Webversie:** localStorage en `detectSessionInUrl` zijn ongewijzigd. De webbuild slaagt.
- **Schoolregels:** gevolgd. Geen AsyncStorage, geen `as` en geen `never`. `null` staat alleen in de adapter, met de reden erbij. Supabase-calls staan in `src/services`. De mappenstructuur is gelijk.
- **Design:** geen ontwerp nodig, er zijn geen schermen gewijzigd.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx expo export -p web` | Geslaagd |
| `npx expo install --check` | Versies in orde |
| `npx expo-doctor` | 17 van 18. Alleen het bekende conflict met de scriptnaam `storybook` |
| Android-build en toestel | Niet uitgevoerd |

## Story_001: hercontrole van N1 en N2

- **Datum:** 22 december 2026
- **Bekeken:** commit `2f43b8e`, alleen de fixes voor N1 en N2
- **Advies:** **geslaagd met opmerkingen**. N1 en N2 zijn opgelost, de story kan naar testing. Niets is op een toestel getest.

| # | Oordeel | Bewijs |
| --- | --- | --- |
| N1 | **Opgelost** | Script: wissen, een kortere en een even lange sessie bewaren, telkens bij 7 soorten leesfouten (21 combinaties). Alles slaagt en er blijven geen oude stukken achter. De oude code faalt zodra het aantal onleesbaar is. Schrijf- en wisfouten geven nog altijd de Nederlandse melding |
| N2 | **Opgelost** | Script met de echte store: met een verlopen token en zonder internet geeft `logout` na ongeveer 20 seconden een Nederlandse fout. `profiel.tsx` vangt die op en toont ze onder de knop (code gelezen, niet op een scherm bekeken). Opnieuw proberen kan, want `isLoading` gaat terug uit. De summary klopt nu |

### Nieuwe opmerkingen (niet-blokkerend)

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N6 | De melding wordt niet vanzelf voorgelezen, terwijl `design.md` (regel 29) dat vraagt. De summary vermeldt dit zelf | `app/(app)/profiel.tsx`, regel 42 en `src/components/primitives/Text.tsx` | Geef `Text` een optionele `accessibilityLiveRegion` zodra een volgende story ook foutmeldingen toevoegt |
| N7 | Komt het internet terug, dan mislukt opnieuw uitloggen nog tot 60 seconden na de mislukte poging. De melding wijst dan ten onrechte naar de verbinding. De oorzaak zit in Supabase, de summary vermeldt dit zelf | `authService.ts`, `toFriendlyError` | Aanvaardbaar. Eventueel "Probeer het over een minuut opnieuw." bij uitloggen |

N3, N4 en N5 vielen buiten deze hercontrole en blijven open.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| Script met de echte adapter, Supabase-client en store, en een nagebootste SecureStore en netwerk | Geslaagd. Staat niet in de repo |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| Cypress, webbuild en toestel | Niet herhaald. Volgens de summary slagen `login.cy.ts` en de webbuild |

## Story_003 en Story_004: foto bij een rating (taak 3)

- **Datum:** 23 december 2026
- **Bekeken:** commits `44b6283` en `4d51c3b`, vergeleken met beide stories, `design.md`, `architecture.md`, ADR002 en `CLAUDE.md`
- **Advies:** **eerst herwerken**. Los B1 op vóór testing. De afscherming van de foto's (RLS) is in orde. Niets is op een toestel of in de echte Supabase getest.

### Blokkerend

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| B1 | **Een verwijderde foto wordt toch gedeeld.** Tijdens het posten blijven de fotoknoppen en "Sluiten" actief. Tikt de gebruiker tijdens de upload op "Verwijder foto", dan verdwijnt het voorbeeld, maar de rating wordt met de foto gepost. Met "Sluiten" is het formulier leeg en wordt de rating toch gepost. De app kan een geposte rating of foto niet verwijderen. Op een trage verbinding duurt de upload enkele seconden. Nagebootst op web met een upload van 3 seconden. Strijdig met Story_003 AC2. "Sluiten" deed dit al, maar door de upload is de kans nu groter | `toevoegen.tsx`, `handleSave`, `removePhoto` en `handleClose`. `PhotoField.tsx` | Schakel de fotoknoppen en "Sluiten" uit zolang `isSaving` waar is. `design.md` voorziet al een optionele `disabled` op `StyledButton`. Voeg een Cypress-test met een trage upload toe |

### Niet-blokkerend

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N8 | **Dezelfde foto wordt telkens opnieuw gedownload.** Elk bezoek aan Home of Mijn ratings maakt nieuwe signed URLs, en een nieuwe URL zit niet in de cache. Nagebootst op web: 4 downloads van één foto bij 4 schermbezoeken. Dat kost mobiele data | `photoService.ts`, `getSignedPhotoUrls` | Hergebruik een link in het geheugen tot kort voor hij vervalt. Wis die lijst bij uitloggen |
| N9 | **Onduidelijke fout bij een verlopen sessie zonder internet.** `getCurrentUserId` negeert de fout van Supabase en geeft "Je bent niet ingelogd.", niet de tekst uit `design.md`. Het formulier blijft wel staan. Alleen in de code gezien | `authService.ts`, `getCurrentUserId` en `photoService.ts`, `uploadPhoto` | Geef bij een netwerkfout de melding over de internetverbinding. Kan samen met Story_007 |
| N10 | **Grote foto's vragen veel geheugen.** Het pakket laadt de foto eerst op volle grootte. Een foto van 50 megapixel neemt zo ongeveer 200 MB in. Op een zwakkere gsm kan de app stoppen en is het formulier weg. Niet nagebootst | `photoService.ts`, `createJpegOnNative` | Test op de gsm met de hoogste resolutie van de camera |
| N11 | Er is geen index op `ratings.photo_url`. De leesregel zoekt per foto van iemand anders in alle ratings. Bij weinig ratings merk je dat niet | `002_photo_privacy.sql` | Eventueel een index in een volgende migratie |

**Vroegere opmerkingen**

- **N3, nog open:** Loïc beslist over de opslagtoestemmingen. Het klopt dat `WRITE_EXTERNAL_STORAGE` nodig is voor de camera op Android 9 of ouder (nagekeken in `expo-image-picker`). Blokkeer die dus alleen als je die versies niet ondersteunt.
- **N6, half opgelost:** `Text` heeft nu `announce`, maar `logout-error` in `profiel.tsx` gebruikt het nog niet.

### Acceptatiecriteria

| Criterium | Oordeel | Bewijs |
| --- | --- | --- |
| 003 AC1 posten en tonen | In orde op web | `photo.cy.ts` |
| 003 AC2 verwijderen | **Niet in orde tijdens het posten** | `photo.cy.ts` slaagt vóór het posten. Zie B1 |
| 003 AC3, AC4 afscherming | In orde, nog te testen in Supabase | Eigen SQL-test, zie hieronder |
| 003 AC5 geen gps | In orde op web, nog te testen op toestel | `photo.cy.ts`. Op Android wordt de foto opnieuw als JPEG bewaard (code gelezen) |
| 003 AC6, 004 AC3 weigeren | In orde in de code, nog te testen op toestel | Servicetest. De kaart met uitleg is alleen gelezen |
| 003 AC7, 004 AC4 annuleren | In orde, camera nog te testen op toestel | `photo.cy.ts` en servicetest |
| 003 AC8, AC9 fouten | In orde | `photo.cy.ts` en servicetest |
| 003 AC10 foto niet te laden | In orde op web | `photo.cy.ts` |
| 004 AC1, AC2 maken en vervangen | In orde in de code, nog te testen op toestel | Servicetest voor AC1, code gelezen voor AC2 |
| 004 AC5 web | In orde | `photo.cy.ts` |

### Aandachtspunten uit de opdracht

- **RLS:** in orde. Zonder 002 zag de buitenstaander alle foto's, met 002 geen enkele. Vreemde paden in een eigen rating of avatar geven geen toegang. Uploaden in of verwijderen uit een vreemde map lukt niet. Na het verlaten van de groep ziet de groepsgenoot de foto's niet meer. 002 is herhaalbaar.
- **Toestemmingen:** de camera wordt pas gevraagd na een tik. De galerij vraagt niets.
- **Foutafhandeling:** Nederlandse meldingen en opruimen na een fout. Zie B1 en N9.
- **Webversie:** alleen "Kies uit galerij". De service worker bewaart geen foto's van Supabase.
- **Schoolregels:** gevolgd. Geen `null`, `never` of `as` in de nieuwe code, op de naam in `import * as` na. Supabase-calls staan alleen in `src/services`. De mappenstructuur is gelijk.
- **Design:** gevolgd. De afwijking bij "Galerij geweigerd" is terecht, want er is geen toestemming nodig.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| 001 en 002 (twee keer) in een lokale Postgres (PGlite), met nagebootste `auth` en `storage` en drie accounts | Geslaagd. Staat niet in de repo |
| `node --test tests/photo-service.test.mjs` | 11 van 11 |
| Cypress `photo.cy.ts`, `safe-area.cy.ts` en `fonts.cy.ts` op een verse webbuild | 8 van 8, 9 van 9 en 2 van 2 |
| Tijdelijke Cypress-tests voor B1 en N8 | Tonen beide problemen aan. Staan niet in de repo |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx expo export -p web` | Geslaagd |
| `login.cy.ts`, `rate-beer.cy.ts` en `join-group.cy.ts` | Niet uitgevoerd, want ze gebruiken de echte database |
| Android-build en toestel | Niet uitgevoerd |


## Story_003: hercontrole van B1

- **Datum:** 23 december 2026
- **Bekeken:** de nog niet gecommitte fix voor B1, bovenop commit `1d5c2f8`
- **Advies:** **geslaagd met opmerkingen**. B1 is opgelost, Story_003 en Story_004 kunnen naar testing. Niets is op een toestel getest.

| # | Oordeel | Bewijs |
| --- | --- | --- |
| B1 | **Opgelost** | Tijdens een upload van 3 seconden reageren "Verwijder foto", "Kies uit galerij" en "Sluiten" niet op een klik of op Enter. Het voorbeeld en het formulier blijven staan. Na het posten werken de knoppen weer, ook als de upload mislukt. Zet je de fix uit in dezelfde webbuild, dan falen de 2 nieuwe tests. "Maak foto" gebruikt dezelfde `disabled`, maar staat niet op web (code gelezen) |

Story_003 AC2 is daarmee in orde op web, en nog te testen op toestel.

### Nieuwe opmerking (niet-blokkerend)

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N12 | **Een groep uitvinken tijdens het posten telt niet mee.** De rating en de foto worden toch met die groep gedeeld, en de app kan dat niet ongedaan maken. Nagebootst op web. Ook een late wijziging van bier, score, review of café gaat verloren. Dit bestond al en de summary vermeldt het. Het valt buiten AC2, maar lijkt op B1 | `toevoegen.tsx`, `toggleGroup` en `ChoiceChip.tsx` | Schakel minstens de groepen uit zolang `isSaving` waar is |

N8 tot N11 vielen buiten deze hercontrole en blijven open, net als N3 en N6.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| Cypress `photo.cy.ts`, `safe-area.cy.ts` en `fonts.cy.ts` op een verse webbuild | 10 van 10, 9 van 9 en 2 van 2 |
| `photo.cy.ts` op dezelfde build met de fix uitgezet | 8 van 10. Alleen de 2 nieuwe tests falen, zoals verwacht |
| Tijdelijke Cypress-tests voor Enter en N12 | 2 van 2. Staan niet in de repo |
| `node --test tests/photo-service.test.mjs` | 11 van 11 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx expo export -p web` | Geslaagd |
| `login.cy.ts`, `rate-beer.cy.ts` en `join-group.cy.ts` | Niet uitgevoerd, want ze gebruiken de echte database |
| Android-build en toestel | Niet uitgevoerd |

## Review van Story_002, 005, 006, 007 en 008 samen

- **Datum:** 23 december 2026
- **Bekeken:** alle commits van deze vijf stories, beoordeeld zoals de code nu op `b4bbcc1` staat. Vergeleken met de stories, `design.md`, `architecture.md`, de ADR's en `CLAUDE.md`
- **Klopt:** geen van deze stories had al een review
- **Kort:** geen blokkerende bevindingen. "Punt" verwijst naar de tabel "Punten" bij de Tussencontrole in `test-results.md`

**Belangrijk, op te lossen in de code:** N12, N13, punt 1 en punt 2. Geen ervan vraagt SQL of een native wijziging.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `node --test`, elk bestand in `tests/` | 44 van 44 |
| Broncode van de gebruikte pakketten (React Native, `expo-network`, `expo-location`, `auth-js`, `postgrest-js`) | Gelezen waar een bevinding ervan afhangt |
| Cypress en webbuild | Niet herhaald. Volgens de Tussencontrole geslaagd op `cd632b5`, en sindsdien wijzigden alleen tests en verslagen |
| Android-build en toestel | Niet uitgevoerd. De nieuwe bevindingen zijn gelezen in de code, niet nagebootst |

## Story_002: veilige zones, toetsenbord en lettertypes (taak 2)

- **Bekeken:** `c4a1af6` en `2b912cb`
- **Advies:** **geslaagd met opmerkingen**

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N13 | Belangrijk | **Op Android doet de eerste tik niets als het toetsenbord open is.** `Screen` stelt `keyboardShouldPersistTaps` niet in. Een `ScrollView` van React Native gebruikt dan "never": de eerste tik sluit alleen het toetsenbord. Voorbeeld: typ "Duvel" op Toevoegen en tik op het resultaat, dan wordt er niets gekozen. Hetzelfde bij "Inloggen", "Join" en "Opslaan" op Profiel. "Post rating" staat buiten de scrollinhoud en werkt wel. Op web bestaat dit niet, dus Cypress ziet het niet | `src/components/primitives/Screen.tsx:51` | `keyboardShouldPersistTaps="handled"` op de `ScrollView`. Daarna testen op de gsm |

- **Punt 2** (lettertypes mislukken zonder spoor, `src/hooks/useAppFonts.ts:39`): bevestigd, **belangrijk**. De gebruiker merkt het aan lege iconen, en deze fout is al eens onopgemerkt gebleven. Log ook de time-out van 5 seconden.
- **Punt 6** (icoon-lettertype geeft een onafgehandelde fout): bevestigd, **klein**.

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1, AC2, AC5 | In orde in de code en op web. AC1 en AC2 nog te testen op toestel |
| AC3 toetsenbord | In orde in de code: `adjustResize` is de standaard en de app richt zich op Android 14 (target 34), dus het scherm krimpt. Nog te testen op toestel. Zie N13 |
| AC4 terugknop | In orde in de code, nog te testen op toestel |

## Story_005: locatie bij een foto (taak 4)

- **Bekeken:** `20a8d8a`, `8a77608` en migratie 003
- **Advies:** **geslaagd met opmerkingen**

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N12 | Belangrijk | **Nog open, en zwaarder door deze story.** De groepen blijven aantikbaar tijdens het posten. Vink je tijdens de upload een groep uit, dan toont het scherm ze als uitgevinkt, maar die groep krijgt toch je rating, je foto en nu ook je exacte locatie. De app kan dat niet ongedaan maken | `app/(app)/toevoegen.tsx:506-512` (keuze) en `:264` (vastgelegd bij de tik), `src/components/ChoiceChip.tsx` | Een optionele `disabled` op `ChoiceChip`, aan zolang `isSaving` waar is |
| N14 | Klein | **Na een weigering helpt de instellingen openen niet meteen.** De melding zegt "Sta locatie toe in je instellingen". Doe je dat en kom je terug, dan blijft de weigering staan, zonder knop. Pas met een nieuwe foto probeert de app opnieuw | `src/components/LocationField.tsx:37-41` | Toon ook bij `denied` de knop "Locatie toevoegen". Pas dan `design.md` mee aan, want die voorziet daar geen knop |

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1 tot AC7, AC9 | In orde. De foto-teller negeert een locatie die te laat komt, en zonder foto gaat er geen mee |
| AC8 database weigert | In orde. Vijf checks, herhaalbaar, alles in één transactie |

- **RLS:** in orde. De locatie staat op `ratings`, en `ratings_select_own_or_shared` geldt voor de hele rij.
- **Toestemmingen:** in orde. Pas na een tik, nooit op de achtergrond. `ACCESS_BACKGROUND_LOCATION` is geblokkeerd.

## Story_006: groep joinen met een QR-code (taak 5)

- **Bekeken:** `ad39ead`
- **Advies:** **geslaagd met opmerkingen**

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N15 | Klein | **De scanner merkt een toestemming uit de instellingen niet op.** De app vraagt de toestemming alleen bij het openen. Na twee weigeringen is er geen knop "Camera toestaan" meer. Zet je de camera aan in de instellingen en keer je terug, dan staat er nog altijd "Geen toegang tot je camera". Sluiten en opnieuw openen lost het op | `app/(app)/groepen/scan.tsx:62` en `:120` | Lees de toestemming opnieuw zodra de app weer actief wordt |
| N16 | Klein | **De Android-terugknop werkt tijdens het joinen.** "Sluiten" en "Annuleren" zijn dan uit, maar de terugknop van het toestel niet. Je komt op Groepen terwijl het joinen doorgaat. De melding komt nooit, en de groep staat pas in de lijst als die opnieuw laadt | `app/(app)/groepen/scan.tsx:82-91` | Hou de terugknop tegen zolang `phase.kind` "joining" is, zoals op het groepsdetail |
| N17 | Klein | **"Joinen mislukt" terwijl je wel lid bent.** Valt de verbinding weg tussen het joinen en het ophalen van de naam, dan gooit `getGroup` een fout. Dit bestond al bij het intypen. Opnieuw proberen geeft "Je bent al lid" | `src/services/groupService.ts:136` | Vang die fout apart op met een melding dat het joinen gelukt is |
| N18 | Klein | **TalkBack leest een `Toast` niet vanzelf voor.** Op Android geeft de rol `alert` alleen een omschrijving, geen aankondiging. "Je bent lid van ..." en "Je gebruikersnaam is aangepast." worden dus niet gemeld, terwijl `design.md` hoofdstuk 2 dat vraagt | `src/components/primitives/Toast.tsx:17` | `accessibilityLiveRegion="polite"`, zoals in `OfflineBanner`. Neem N6 mee |

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1, AC2, AC4, AC5, AC7, AC8, AC9 | In orde in de code, camera nog te testen op toestel |
| AC3 melding en lijst | In orde, behalve bij N16 |
| AC6 onbekend of al lid | In orde. Zie N17 voor een weggevallen verbinding |

- **ADR004:** gevolgd. `parseGroupQrText` controleert de tekst vóór `normalizeInviteCode`.
- **RLS:** ongewijzigd. Joinen gaat alleen via `join_group_by_code`.
- **Web:** geen scanknop, en `/groepen/scan` stuurt door naar Groepen.

## Story_007: melding zonder internet (taak 6a)

- **Bekeken:** `232fb5b` en `866ffa6`
- **Advies:** **geslaagd met opmerkingen**

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N19 | Klein | **Posten heeft geen tijdslimiet.** React Native zet op Android geen time-out op een aanvraag, en de app ook niet. Op wifi zonder echt internet is er ook geen balk. "Post rating" kan dan lang blijven draaien, met de fotoknoppen en "Sluiten" uit. Sluit je de app, dan is het formulier weg. Hoe lang het duurt, is niet gemeten | `src/services/supabaseClient.ts:21`, `src/services/ratingService.ts:253` | Loïc beslist. Een limiet op de upload van de foto is veilig. Op het opslaan zelf niet: de rating kan dan toch bewaard zijn, en opnieuw posten geeft een dubbele |
| N20 | Klein | **Het groepsdetail laadt niet opnieuw als de verbinding terug is.** Open je een groep zonder internet, dan staat er "Groep niet gevonden", ook nadat de balk weg is. "Opnieuw proberen" werkt wel. De story vraagt dit scherm niet | `app/(app)/groepen/[id].tsx:65` | `useLoadOnFocus(load)`, zoals op de andere schermen |

- **Punt 1** (groepen niet geladen toont "Je zit nog in geen groep", `app/(app)/toevoegen.tsx:92`, `:105` en `:498`): bevestigd, **belangrijk**. Niet blokkerend, want de app zegt vóór het posten dat alleen jij de rating ziet. Het gebeurt ook **tijdens het laden**, niet alleen na een fout. Zonder verbinding probeert Supabase een leesactie eerst 3 keer opnieuw, samen 7 seconden wachten. Los beide op. Een rating is achteraf niet meer te delen in de app.
- **N9 is opgelost voor het posten:** zonder internet geeft `toPostError` nu altijd de offline melding, ook bij een verlopen sessie.

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1 tot AC4 | In orde op web en in de code, nog te testen op toestel |
| AC5, AC6 één rating, niets vanzelf | In orde. Supabase probeert alleen leesacties opnieuw, nooit het opslaan |
| AC7 schermlezer | In orde in de code, nog te testen met TalkBack |

### Review van punt 12: verouderd "geen groep"

- **Datum:** 23 december 2026
- **Bekeken:** `f390c78` en de tests in `a6c07c0`, beoordeeld op `a6c07c0`. `4a8b2b7` alleen als context
- **Advies:** **geslaagd met opmerkingen.** De wijziging doet wat ze belooft. N22 is een andere weg naar hetzelfde probleem en bestond al

#### Blokkerend

Geen.

#### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N22 | Belangrijk | **"Geen groep" kan nog altijd fout zijn, na een verlopen sessie.** Voorbeeld: je hebt groepen, de app staat meer dan een uur op de achtergrond en je opent ze zonder internet. Het vernieuwen van de sessie mislukt, en Supabase onthoudt die fout 60 seconden. Komt de verbinding in die tijd terug, dan vraagt de app de groepen op zonder login. De database geeft dan geen fout, maar een lege lijst. Je groepen verdwijnen en er staat "Je zit nog in geen groep". Even later werkt de sessie weer, maar de groepen laden niet opnieuw. Post je dan, dan wordt de rating met niemand gedeeld, en dat is niet te herstellen. Dit bestond al voor `f390c78`. Home en Groepen gebruiken dezelfde functie | `src/services/groupService.ts:36-45`, gevolg in `app/(app)/toevoegen.tsx:118` | Controleer in `getMyGroups` eerst of er een sessie is en gooi anders de bestaande fout. Dan blijven groepen die er al stonden staan, en anders komt "Opnieuw proberen" |
| N23 | Klein | **Geen test in de repo post tijdens het laden.** De tests posten pas na de fout. Blokkeert iemand later alleen nog bij een fout, dan blijft alles groen, terwijl een rating tijdens het laden met niemand gedeeld wordt | `cypress/e2e/offline.cy.ts:206` en `:257` | Tik in een test op "Post rating" terwijl "Je groepen laden…" er staat, en controleer dat er niets gepost is |
| N24 | Klein | **TalkBack meldt het laden niet.** Na "Opnieuw proberen" verdwijnt de knop en komt er tekst zonder aankondiging. Alleen een nieuwe fout wordt voorgelezen. Dit komt uit `4a8b2b7`, maar wie in geen groep zit krijgt die laadtekst nu bij elk bezoek | `app/(app)/toevoegen.tsx:319` | Kondig het laden alleen aan na een tik op "Opnieuw proberen", niet bij elk bezoek |
| N25 | Klein | **Het ontwerp loopt achter.** `design.md` beschrijft het laden, de fout en het geblokkeerde posten bij de groepen niet | `design.md:268-294` | Laat `adf-designer` dit aanvullen |

**Bewijs voor N22:** nagebootst met de Supabase-versie van de app (2.118.0), een verlopen sessie en een nagemaakte server. Het vernieuwen gaf na 25 seconden op. De aanvraag na het herstel vertrok met de anon key en kreeg een lege lijst zonder fout. 61 seconden later werkte de sessie weer. Niet nagebootst in de app zelf of met de echte database. Dat die een lege lijst geeft, volgt uit `001_init.sql:264` (alleen voor ingelogde gebruikers). `location-privacy.cy.ts:93` verwacht hetzelfde bij ratings.

#### Punt 13 en 14

- **Punt 13: klein klopt.** Er gaat niets verloren en opnieuw posten werkt. De tekst is wel verwarrend voor wie in geen groep zit: "Probeer opnieuw als je groepen er staan". Wis bij het oplossen alleen deze melding, niet een andere fout zoals "Kies eerst een bier".
- **Punt 14: klein klopt.** React Native zet op Android inderdaad geen tijdslimiet. Op zo'n netwerk zou het posten zelf ook blijven hangen (N19), en van tab wisselen start een nieuwe poging. Een limiet hier is veilig, want het is een leesactie. Laat een antwoord dat na de limiet komt wel nog tellen.
- **Een nieuwe groep naast je oude ontbreekt zonder melding:** klein. Het scherm toont wel juist met welke groepen je deelt.

#### Nagekeken en in orde

| Onderwerp | Oordeel |
| --- | --- |
| Tellen van de pogingen | Elke start telt, ook via "Opnieuw proberen" en bij verbinding. Alleen het laatste antwoord of de laatste fout telt |
| Weggaan, terugkomen en uitloggen | Van tab wisselen houdt het scherm en het formulier. Uitloggen haalt het scherm weg, dus een laat antwoord komt niet bij een ander account terecht |
| Herladen tijdens het posten | De groepen liggen vast bij de tik. Een lijst die dan wijzigt, verandert de rating niet |
| AC4 | Groepen en keuze blijven bij een mislukte poging. Zie N22 voor een lege lijst die geen fout is |
| Schoolregels | Gevolgd: geen `null`, `never` of `as`, de aanvraag staat in `src/services` en de UI gebruikt de primitives |
| Tests | Ze bewijzen het gedrag van punt 12. De aanpassing met `no-store` is nodig om een laat antwoord echt laat te laten komen, en de tegenproeven in `test-results.md` falen zoals verwacht |

#### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `node --test`, elk bestand in `tests/` | 46 van 46 |
| Cypress en webbuild | Niet herhaald. De resultaten komen uit `test-results.md` |
| Toestel | Niet getest |

## Story_008: gebruikersnaam aanpassen (taak 6b)

- **Bekeken:** `cd632b5`
- **Advies:** **geslaagd met opmerkingen**

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N21 | Klein | **Een fout terwijl de naam wel gewijzigd is.** Na `profiles` volgt `updateUser`, dat ook de sessie bewaart. Mislukt SecureStore daar, dan geeft Supabase die fout niet terug maar gooit het ze. De gebruiker ziet "Je login kon niet veilig bewaard worden" en de oude naam, terwijl zijn vrienden de nieuwe zien. Het commentaar bij de functie belooft dat er dan geen fout komt. Kleine kans | `src/services/authService.ts:127` | Zet `updateUser` in een `try/catch` |

- **N6, nog half open:** `logout-error` heeft nog altijd geen `announce` (`app/(app)/profiel.tsx:116`), hoewel deze story het bestand wijzigde. **Klein.**
- **Punt 7** (lang laadscherm als de database onbereikbaar is, `src/services/authService.ts:34-38`): bevestigd, **klein**. De oorzaak zijn dezelfde 3 nieuwe pogingen van Supabase. `.retry(false)` op deze ene leesactie haalt die 7 seconden weg, en de naam komt dan uit de sessie.
- **Punt 9** (uitloggen beëindigt elke sessie, `src/services/authService.ts:132`): bevestigd, **klein**. Loïc beslist.

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1 tot AC5 | In orde. Zie N21 voor een uitzondering bij AC1 |
| AC6 naam van een ander | In orde. `profiles_update_self` controleert de rij voor en na de wijziging |

## Stand van de open opmerkingen

- **Andere punten van de Tussencontrole:** eens met de ernst van 3, 5, 8, 10 en 11. Punt 4 is met deze review afgehandeld.
- **Vroegere opmerkingen die open blijven:** N3 (zelfde als punt 8), N8, N10 en N11. Niet opnieuw beoordeeld.
- **Schoolregels:** gevolgd in de vijf stories. Supabase-calls staan alleen in `src/services`, er is geen nieuwe `never` of `as`, en `null` komt alleen voor in een vergelijking met `expo-font` (`useAppFonts.ts:39`). De mappenstructuur is gelijk.
- **Aanname:** de webbuild en Cypress zijn niet herhaald, omdat de app-code sinds de Tussencontrole niet gewijzigd is.

## Story_009: account en foto's verwijderen (taak 6c)

- **Datum:** 23 december 2026
- **Bekeken:** commit `785f566`, vergeleken met de story, `design.md`, `architecture.md`, ADR005 en `CLAUDE.md`
- **Advies:** **geslaagd met opmerkingen**. Los N26 op vóór Loïc `004_delete_account.sql` uitvoert. Nu is dat nog één regel in een nieuw bestand, later vraagt het een extra migratie.

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N26 | Belangrijk | **Een groep kan toch verdwijnen voor de anderen (BR-33, AC5).** Verwijderen de maker en zijn opvolger op hetzelfde moment hun account, dan gaat de groep naar de opvolger en verdwijnt ze meteen mee met hem. Een derde lid verliest de groep, definitief. Nagebootst met twee verbindingen in een echte Postgres. In de omgekeerde volgorde krijgt de maker een fout en lukt opnieuw proberen. De kans is heel klein: beide moeten binnen enkele milliseconden vallen | `supabase/migrations/004_delete_account.sql:22-28` | Laat verwijderingen op elkaar wachten. Zet vóór het vastzetten van de groepen: `perform pg_advisory_xact_lock(hashtext('delete_own_account'));`. Getest op een kopie: de groep blijft in beide volgordes, zonder fout |
| N27 | Klein | **Een foto kan achterblijven, ook op hetzelfde toestel.** De summary noemt een ander toestel. De tabs blijven ook werken: post een rating met foto op traag internet, ga naar Profiel en verwijder je account. Is de upload pas daarna klaar, dan mislukt de rating, en het opruimen ook, want de sessie is weg. Niemand ziet de foto nog, maar alleen de beheerder kan ze verwijderen. Afgeleid uit de code, niet nagebootst | `src/services/photoService.ts` (`deleteAllMyPhotos`), `src/services/ratingService.ts` (`postRating`) | **Aanvaard door Loïc op 23 december 2026.** Voorstel was: aanvaarden en in ADR005 noteren, of het verwijderen weigeren zolang er een rating gepost wordt |
| N28 | Klein | **Een spatie achter VERWIJDER houdt de knop uit, zonder uitleg.** Sommige toetsenborden zetten zelf een spatie na een gekozen suggestie, en die zie je niet. Niet getest op toestel | `src/components/DeleteAccountConfirm.tsx`, `disabled` | Vergelijk met `typedWord.trim()` |
| N29 | Klein | **"Je account bestaat nog" is niet altijd zeker.** Valt de verbinding weg na het verwijderen maar vóór het antwoord, dan is het account wel weg. Opnieuw proberen is veilig. De tekst komt letterlijk uit `design.md` | `src/services/accountService.ts:5` | Bijvoorbeeld: "Je foto's zijn verwijderd, maar we weten niet zeker of je account weg is. Probeer opnieuw." Pas `design.md` mee aan |

- **N6, nog half open:** `logout-error` heeft nog altijd geen `announce`, hoewel deze story `app/(app)/profiel.tsx` opnieuw wijzigde. **Klein.**

### Acceptatiecriteria

| Criterium | Oordeel | Bewijs |
| --- | --- | --- |
| AC1, AC2 bevestigen en annuleren | In orde | Cypress. Zie N28 |
| AC3 loginscherm en sessie gewist | In orde, opnieuw inloggen nog te testen met de echte Supabase | Cypress en unit tests |
| AC4 alles weg, ook boven 100 foto's | In orde. Zie N27 | Unit test met 250 foto's, de cascade in Postgres |
| AC5 groep blijft | In orde, behalve bij N26 | Postgres: het lid met de oudste `joined_at` wordt maker |
| AC6, AC10 lege groep weg, bieren blijven | In orde. Cafés hebben dezelfde regel, maar zijn niet apart getest | Postgres |
| AC7, AC8 fout en opnieuw proberen | In orde. Zie N29 | Cypress en unit tests |
| AC9 alleen het eigen account | In orde | Postgres: `anon` en een aanvraag zonder gebruiker worden geweigerd. De functie heeft geen parameters |

### Aandachtspunten uit de opdracht

- **RLS:** in orde. De functie omzeilt RLS bewust (`security definer`), maar werkt alleen met `auth.uid()` en heeft een leeg `search_path`. Foto's verwijderen gaat via `photos_delete_own_folder`, dus alleen in de eigen map.
- **Toestemmingen:** geen nieuwe.
- **Foutafhandeling:** in orde. Een lege fotolijst door een verlopen sessie (N22) telt hier niet als "geen foto's".
- **Webversie:** in orde. Geen alert, en de sessie verdwijnt ook uit localStorage.
- **Schoolregels:** gevolgd. Geen `never` of `as`. De ene `null` (`useScreenReaderFocus.ts:20`) heeft een reden erbij. Supabase-calls staan in `src/services`, en de mappenstructuur is gelijk.

## Story_010: privacyverklaring zonder account (taak 6c)

- **Bekeken:** commit `785f566`
- **Advies:** **geslaagd met opmerkingen**

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N30 | Klein | **De verklaring zwijgt over technische gegevens.** Supabase Auth bewaart normaal bij een login ook het IP-adres en het soort toestel, en kan een logboek met e-mailadressen bijhouden dat niet mee verdwijnt met het account. De webversie staat bij Vercel, en die wordt niet genoemd. Dit is algemene kennis over beide diensten, niet nagekeken in dit project | `app/privacy.tsx`, "Welke gegevens we bewaren" en "Waar je gegevens staan" | Loïc: kijk in Supabase of `auth.audit_log_entries` gevuld is. Voeg daarna één zin toe over deze gegevens en over Vercel |
| N31 | Klein | **De verklaring openen wist een half ingevuld formulier**, op registreren en op Toevoegen. De summary vermeldt dit. Vooral bij registreren valt het op, want de link staat onder de ingevulde velden | `app/login.tsx`, `openPrivacy` | **Aanvaard door Loïc op 23 december 2026.** Voorstel was: aanvaarden, of de naam en het e-mailadres bewaren. Bewaar het wachtwoord niet en zet niets daarvan in de URL |

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1, AC2 openen en terug | In orde op web, met Cypress. De Android-terugknop is nog te testen |
| AC3, AC4, AC6 inhoud | In orde. Frankfurt en het contactadres staan erin, zoals beslist in `stories.md` en `design.md` |
| AC5 klopt met de code | In orde. De zinnen over foto, locatie, plaatsnaam, kaart, foto-link en groepen vergeleken met de services en de RLS. De afwijkingen van `design.md` zijn terecht. Zie N30 voor wat ontbreekt |

## Uitgevoerde controles voor Story_009 en Story_010

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `node --test`, elk bestand in `tests/` | 57 van 57 |
| `npx expo export -p web` | Geslaagd |
| Cypress op die webbuild: `account.cy.ts` en `username.cy.ts`, met een nagebootste Supabase | 14 van 14 |
| Migraties 001 tot 004 in een tijdelijke lokale Postgres, met nagebootste `auth` en `storage`. 004 twee keer uitgevoerd | Geslaagd, behalve N26. Staat niet in de repo |
| Andere Cypress-tests, de echte Supabase en een toestel | Niet uitgevoerd |

## Story_011: code opruimen volgens de schoolregels (taak 6d)

- **Datum:** 23 december 2026
- **Bekeken:** `0450df8`, en `600fc10` en `ab3dbeb` voor punt 22, 23, T2 en T3. Vergeleken met de story, `design.md`, `architecture.md` en `CLAUDE.md`
- **Advies:** **geslaagd met opmerkingen**. TalkBack op toestel is nog te testen (test 56 tot 59)

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N32 | Klein | **Vier basiscomponenten halen de 48 hoogte niet.** `Checkbox`, `Radio`, de acties in `Menu` en het kruisje van `Tag` hebben geen minimumhoogte. Ze komen van de starter en staan op geen enkel scherm. De story verbiedt een ander uiterlijk, dus dit is geen fout van taak 6d | `Checkbox.tsx:29`, `Radio.tsx:30`, `Menu.tsx:53`, `Tag.tsx:40` | Aanvaarden, of `minHeight: 48` toevoegen zodra een scherm ze gebruikt |

### Acceptatiecriteria

| Criterium | Oordeel | Bewijs |
| --- | --- | --- |
| AC1 `details` naar Home of login | In orde | Code gelezen, `cleanup.cy.ts`. De map bestaat nog |
| AC2 `Row`, `Stack`, `Menu` | In orde | De maten zijn gelijk aan vroeger. `undefined` teruggeven mag in deze versie van React |
| AC3 labels en rollen | In orde in de code | Elke klikbare `Card` geeft een label mee met alle tekst van de kaart. TalkBack nog te testen |
| AC4 zoektocht naar typen | In orde | Zelf herhaald: 9 keer `null` en 2 keer `console.error`, allemaal in de lijst |
| AC5 API-calls | In orde | Zelf herhaald: geen buiten `src/services` |
| AC6 zelfde uiterlijk | In orde op web | Uit `test-results.md`, niet herhaald |

- **Punt 22 en 23 (Storybook):** in orde. De bouw slaagt en `__DEV__` komt niet meer voor in het resultaat. Dat elke story opent, komt uit de summary.
- **T2 en T3:** in orde. De test negeert alleen de bekende fout van het icoonlettertype. De app vangt die fout nog altijd niet op.

## Laatste oplossingen: punt 15, punt 16, N22, N26, N28 en N29

- **Datum:** 23 december 2026
- **Bekeken:** `ea667d3`, `35034e4`, `1411031`, `b437309`, `cc1e3ba` en `27ed913`
- **Advies:** **geslaagd met opmerkingen**. Los N33 liefst op vóór de preview-build

### Blokkerend

Geen.

### Oordeel per oplossing

| Punt | Oordeel |
| --- | --- |
| 15 leestekens | **Opgelost.** De tekens zijn juist beveiligd, dus een zoekterm kan de filter niet veranderen. Een `*` geeft hoogstens te veel resultaten |
| 16 café niet bevestigd | **Opgelost voor het open formulier.** Zie N33 voor hetzelfde verlies langs een andere weg |
| N22 lege groepen | **Opgelost** voor Toevoegen, Home en Groepen. Zie N35 voor andere schermen |
| N26 groep verdwijnt | **Opgelost in de code.** 005 verschilt alleen in de vergrendeling van 004, en de rechten zijn gelijk. Werkt pas als Loïc 005 uitvoert |
| N28 spatie | **Opgelost** |
| N29 onzekere fout | **Half opgelost.** Zie N34 |

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N33 | Belangrijk | **Een getypt café gaat nog altijd stil verloren als je niets kiest.** Typ "De Kroeg" bij het café, tik geen resultaat aan en post. De rating wordt zonder café bewaard, je ziet "Rating opgeslagen!" en het veld is leeg. Dat is hetzelfde verlies als punt 16, en achteraf niet te herstellen. Bestond al. Gelezen in de code: `handleSave` kijkt niet naar `cafeQuery` | `app/(app)/toevoegen.tsx`, `handleSave` | Ook niet posten als er tekst in het zoekveld staat zonder gekozen café, met een melding. Maak het zoekveld dan leeg bij "Annuleren" in het caféformulier, anders blijft het posten geblokkeerd |
| N34 | Klein | **De app zegt soms toch nog "Je account bestaat nog" terwijl het weg is.** Valt het internet weg net na het verwijderen, dan komt eerst de nieuwe, eerlijke fout. Probeer je opnieuw zonder internet, dan mislukt de stap van de foto's en komt de oude zekerheid terug. Nagebootst met de echte `accountService` en `photoService`. Opnieuw proberen met internet blijft veilig | `src/services/photoService.ts:20`, `PHOTOS_DELETE_ERROR` | Laat "Je account bestaat nog." weg uit die tekst, ook in `design.md:383` en de tests |
| N35 | Klein | **Na een verlopen sessie die niet vernieuwd raakt, geven twee andere plaatsen nog een fout antwoord.** Het groepsdetail zegt "Deze groep bestaat niet of je bent er geen lid van", en zoeken vindt geen enkel bier of café. Er gaat niets verloren. Afgeleid uit de code en de RLS, niet nagebootst | `src/services/groupService.ts` (`getGroup`), `src/services/ratingService.ts` (`searchBeers`, `searchCafes`) | Dezelfde controle met `getCurrentUserId` als in `getMyGroups` |
| N36 | Klein | **De melding van punt 16 blijft staan na "Gebruik dit café" of "Annuleren".** Er staat dan "nog niet toegevoegd" terwijl het café wel gekozen is. Ze verdwijnt bij het posten. Zelfde soort als punt 13 | `app/(app)/toevoegen.tsx`, `confirmNewCafe` en "Annuleren" | Wis alleen deze melding, samen met punt 13 |
| N37 | Klein | **De documenten lopen achter.** De melding van punt 16 staat niet in `design.md`. `architecture.md:54` en het commentaar in `accountService.ts:8` noemen alleen migratie 004 | Zie links | `adf-designer`, `adf-architecture` en `adf-development` |

### Aandachtspunten uit de opdracht

- **RLS:** in orde, geen regels gewijzigd. 005 werkt nog altijd alleen met `auth.uid()` en is niet uitvoerbaar voor `anon`.
- **Toestemmingen:** geen nieuwe.
- **Foutafhandeling:** beter dan voorheen. Zie N33 tot N36.
- **Webversie:** zelfde code en gedrag als op Android. De webbuild is niet herhaald.
- **Schoolregels:** gevolgd in `app/` en `src/`. Geen nieuwe `null`, `never` of `as`. De `null` en `any` in `.storybook/main.ts` komen van de starter.

### Nog open uit vroegere reviews

- Nagekeken en nog open: N6 (`logout-error` zonder `announce`), N19, N20, N21, N30 en punt 13, 14 en 17. Allemaal klein.
- N3, N27, N31 en punt 5 en 8 zijn aanvaard door Loïc.

### Uitgevoerde controles voor Story_011 en de laatste oplossingen

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit`, ook voor `cypress/` | Alleen de 21 bekende TS2307-fouten |
| `node --test`, elk bestand in `tests/` | 93 van 93 |
| `npx storybook build`, naar een tijdelijke map | Geslaagd |
| Verschil tussen 004 en 005 | Alleen de vergrendeling en commentaar |
| Volledige Cypress-suite | **Niet uitgevoerd in deze review.** Ze liep nog in een andere chat. In `development-summary.md:708` staat daarom nog `@@CY@@` in plaats van een resultaat |
| Webbuild, 005 in een echte Postgres, en een toestel | Niet uitgevoerd |

## Hercontrole van N25 en N33 tot N37

- **Datum:** 24 december 2026
- **Bekeken:** `1ba4736` (N33), `728add0` (N34), `6fe6b65` (N35), `9b08e95` (N36) en `b545bad` (samenvatting en tracker). Ook `56762f8` (`design.md`) en `1b38abf` (`architecture.md`)
- **Advies:** **geslaagd met opmerkingen**. Geen blokkerende of belangrijke punten, wel vijf kleine (N38 tot N42)

### Blokkerend

Geen.

### Status per punt

| Punt | Status | Bewijs |
| --- | --- | --- |
| N25 ontwerp groepen | **Opgelost** in `56762f8` | Teksten, toestanden en volgorde vergeleken met `toevoegen.tsx`: gelijk |
| N33 getypt café | **Opgelost** | Elke weg naar "Post rating" met tekst en zonder gekozen café stopt met een melding, ook na "Wijzig". "Annuleren" maakt het veld leeg. Test in de browser geslaagd. Eén rest: tekst die je tijdens het posten typt (N41) |
| N34 "account bestaat nog" | **Opgelost** | De zin komt in `app/` en `src/` niet meer voor. Unit tests en `account.cy.ts` geslaagd |
| N35 verlopen sessie | **Opgelost** | Zelf nagebootst in de browser met een verlopen sessie: zoeken naar een bier en het groepsdetail geven na ongeveer 25 seconden een fout, en er vertrekt geen aanvraag zonder login. Zoeken naar een café: unit test en code gelezen |
| N36 melding over het café | **Opgelost** | Verdwijnt na kiezen, bevestigen, annuleren, openen en leegmaken. Andere meldingen blijven staan. Test in de browser geslaagd |
| N37 documenten | **Half opgelost** | `design.md` en `architecture.md` kloppen. Het commentaar in `src/services/accountService.ts:8` noemt nog alleen `004_delete_account.sql`, terwijl 005 die functie vervangt. Klein, geen gevolg voor de gebruiker. Voor `adf-development` |

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N38 | Klein | **Een oude veldfout staat er nog bij een nieuw formulier.** Tik in "Nieuw café" of "Nieuw bier" op "Gebruik dit ..." met een fout, sluit Toevoegen en open het formulier opnieuw. De fout staat er meteen, voor je iets doet. Ze verdwijnt pas na een geldige bevestiging of "Annuleren". Bestond al. **Nagebootst** in de browser, voor beide | `app/(app)/toevoegen.tsx`, `resetForm` | Wis daar ook `beerFormError` en `cafeFormError` |
| N39 | Klein | **"Groep niet gevonden" staat ook boven een laadfout.** De uitleg eronder klopt ("De groep kon niet geladen worden."), de titel spreekt ze tegen. Bestond al, en `design.md:188` vraagt het zo. **Nagebootst** met een serverfout en met een verlopen sessie | `app/(app)/groepen/[id].tsx:90` | Een neutrale titel bij een laadfout, zoals "Er ging iets mis" op Groepen. Vergelijk daarvoor niet de fouttekst, maar laat de service het verschil aangeven. `adf-designer` past `design.md` mee aan. Kan samen met N20 |
| N40 | Klein | **Niet elke fout wordt voorgelezen**, terwijl `design.md:30` dat vraagt voor nieuwe meldingen. Zonder `announce`: de veldfouten bij "Nieuw bier" en "Nieuw café" en de zoekfout. Hetzelfde geldt voor `login-error`, `join-error` en de fout bij "Nieuwe groep". `logout-error` staat al in N6. Bestond al. Het ontbreken van `aria-live` is **nagebootst** op web voor de veldfouten en de zoekfout, de rest is **gelezen**. Niet getest met TalkBack | `app/(app)/toevoegen.tsx:458` en `:571`, `src/components/SearchPicker.tsx:65`, `app/login.tsx:117`, `app/(app)/groepen/index.tsx:194` en `:225` | Geef deze teksten `announce`, samen met N6 |
| N41 | Klein | **Een café dat je tijdens het posten typt, verdwijnt zonder melding.** Het zoekveld blijft bruikbaar terwijl de rating bewaard wordt. Daarna is het leeg, staat er "Rating opgeslagen!" en is er geen café bewaard. Dit is de rest van N12, waarvan alleen de groepen opgelost zijn. Klein, want de gebruiker had al gepost. **Nagebootst** met een antwoord dat 4 seconden duurt | `app/(app)/toevoegen.tsx`, de velden tijdens `isSaving` | Schakel de velden uit tijdens het posten, zoals de groepen en de foto |
| N42 | Klein | **"Kies eerst een bier." helpt niet als "Nieuw bier" openstaat.** Je vulde een bier in, maar tikte niet op "Gebruik dit bier". Bij het café is er wel een duidelijke uitleg. De melding blijft ook staan nadat het bier gekozen is. Er gaat niets verloren. Bestond al, en `design.md` beschrijft het zo. **Nagebootst** | `app/(app)/toevoegen.tsx`, `handleSave` en `confirmNewBeer` | Een eigen tekst zoals bij het café, en de meldingen over bier en score wissen zodra ze niet meer kloppen. Samen met punt 13, na `adf-designer` |

### Nagekeken en in orde

- **Regressies:** geen gevonden. Zonder café posten kan nog: leeg veld, alleen spaties of "Annuleren".
- **Hetzelfde als N35 op andere plaatsen:** Home, Groepen, Toevoegen, Mijn ratings en joinen controleren ook eerst de sessie. De leden van een groep laden samen met `getGroup`, dus de fout van `getGroup` wint.
- **Schoolregels:** gevolgd. Geen nieuwe `null`, `never`, `any` of `as`, geen kleuren buiten `colors.ts`, API-calls alleen in `src/services`, teksten in het Nederlands.
- **`development-summary.md` en tracker:** kloppen met de code. De aandachtspunten over `design.md` onderaan de samenvatting zijn intussen opgelost door `56762f8`.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit`, ook voor `cypress/` | Alleen de 21 bekende TS2307-fouten |
| `node --test tests/*.test.mjs` | 97 van 97 |
| `npm run test:unit` | 95 van 95 |
| `regression`, `account` en `offline` in Cypress, met een nagebootste Supabase | 50 van 50. Een eerdere run bleef hangen in `regression`, rond het moment dat de pc urenlang stillag, en is gestopt en herhaald |
| Tijdelijke Cypress-tests voor N35 en N38 tot N42 | 8 van 8. In een eerste poging mislukten er 5 door een foute selector in de test zelf. Ze staan niet in de repo |
| De andere 20 Cypress-bestanden, de echte database, een webbuild en een toestel | Niet uitgevoerd in deze review |
| Of de nieuwe tests falen op de oude code | Niet herhaald, komt uit `development-summary.md` |

### Nog open

- N6, N19, N20, N21, N30, de code van N37, N38 tot N42 en punt 13, 14 en 17. Allemaal klein.

## Story_012 en Story_013: akkoord bij het registreren en de privacytekst (deel 1)

- **Datum:** 28 december 2026
- **Bekeken:** de nog niet gecommitte wijzigingen van deel 1, elke zin van `app/privacy.tsx`, alle services, migraties 001 tot 006, `app.json` en `public/sw.js`
- **Advies:** **herwerken**. De code van Story_012 is in orde. In de privacytekst kloppen twee zinnen niet (N43 en N44) Intussen opgelost, zie de hercontrole hieronder

### Blokkerend

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N43 | **De tekst zegt het omgekeerde van wat er gebeurt bij het delen.** Er staat: "zien de groepen die je kiest. Kies je geen groep, dan ziet geen andere gebruiker ze." Maar op Toevoegen staan al je groepen standaard aan. Wie niets kiest, deelt dus met iedereen in al zijn groepen, ook de foto en de locatie. De zin bestond al | `app/privacy.tsx:56`, `app/(app)/toevoegen.tsx:102` en `:329` | "Een rating, met foto en locatie, zie jij en zien de groepen waarmee je ze deelt. Bij het posten staan al je groepen aan. Zet je ze allemaal uit, dan ziet geen andere gebruiker ze." |
| N44 | **"Bij het registreren vink je aan dat je akkoord gaat" is fout voor bestaande accounts.** Die zagen het vakje nooit, en lezen op Profiel toch dat ze op hun aanmaakdatum akkoord gingen. De live PWA op `main` maakt ook nu nog accounts zonder vakje. Opnieuw akkoord vragen blijft buiten scope, maar de zin mag geen akkoord beweren dat er niet was | `app/privacy.tsx:35` | Voeg toe: "Maakte je je account in een oudere versie van de app, dan heb je dit vakje niet gezien." |

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N45 | Middel | **Google ML Kit ontbreekt.** Op Android leest `expo-camera` de QR-code met `com.google.mlkit:barcode-scanning`. Volgens [Google](https://developers.google.com/ml-kit/android-data-disclosure) verzamelt ML Kit gegevens over het toestel, de app en de werking, voor diagnose en gebruikscijfers. De zin "bewaren we geen beeld" klopt wel | `app/privacy.tsx`, "Camera en QR-code"; `node_modules/expo-camera/android/build.gradle:34` | "Op Android leest software van Google (ML Kit) de QR-code. Google kan daarbij technische gegevens verwerken, zoals je soort toestel." |
| N46 | Middel | **De spatiebalk doet niets op het vakje (web).** Nagebootst: Enter werkt, spatie niet. Het vakje is dus bruikbaar met het toetsenbord, maar bij de rol `checkbox` hoort net de spatiebalk. Het is een verplicht vakje, dus los het liefst nu op. React Native Web geeft `onKeyDown` op `Pressable` door | `src/components/primitives/Checkbox.tsx:19` | Alleen op web een `onKeyDown` die bij spatie `preventDefault` en `onChange(!checked)` doet, met een Cypress-test. Hergebruik dit voor `Radio` in Story_014 |
| N47 | Klein | **"Tot je je account verwijdert" is te ruim.** Bieren, cafés en groepen met andere leden blijven bestaan. Dat staat wel juist onder "Alles verwijderen" | `app/privacy.tsx:100` | "Tot je je account verwijdert. Wat dan blijft bestaan, lees je onder \"Alles verwijderen\"." |
| N48 | Klein | **"Verwerkt en bewaart … in Frankfurt" zegt meer dan er nagekeken is.** Loïc keek de regio van de database na, dus "bewaart" klopt. Dat Supabase ook alles daar verwerkt, is niet nagekeken (BR-47) | `app/privacy.tsx:84` | "Supabase verwerkt je gegevens voor ons. De database staat in Frankfurt, Duitsland (EU)." |
| N49 | Klein | **Nagaan of iets bestaat, kan ook met een e-mailadres.** Registreren met een bestaand adres geeft "Er bestaat al een account met dit e-mailadres". De tekst noemt alleen de gebruikersnaam | `app/privacy.tsx:55`, `src/services/authService.ts`, `toFriendlyError` | "Iedereen kan nagaan of een gebruikersnaam of e-mailadres al gebruikt wordt." |
| N50 | Klein | **Alleen de app controleert het vinkje, niet de server.** Wie Supabase rechtstreeks aanspreekt of de live PWA gebruikt, registreert zonder vinkje. Dat volgt uit "geen migratie" (BR-42) | `src/services/authService.ts`, `register` | Aanvaarden en in de samenvatting vermelden |

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| 012 AC1, AC2, AC3 | In orde. `signUp` wordt op één plaats aangeroepen, en alleen via `handleSubmit`, na de controle. Zonder vinkje vertrekt er geen enkele aanvraag naar Auth |
| 012 AC4, AC5, AC6 | In orde op web. De terugknop van Android en TalkBack zijn nog te testen op een gsm |
| BR-43, BR-44 | In orde. De store heeft geen `persist` en er is geen log. De URL krijgt alleen `mode=register`. Gewist na inloggen, na registreren en bij wisselen. Na een mislukte poging blijft alles staan, zoals gevraagd |
| 013 AC1 | **Niet gehaald** door N43 en N44. N45 ontbreekt in de vergelijking |
| 013 AC2, AC3, AC4, AC6 | In orde |
| 013 AC5 | Nog niet van toepassing. Weergave en taal staan er terecht nog niet in (BR-46) |

### Privacytekst: de rest

- **Alle andere zinnen kloppen** met de code, ook die over foto's, plaatsnaam, kaart, foto-link, QR-code, naam wijzigen, offline bestanden, login op het toestel en account verwijderen.
- **N30 is opgelost.** De zinnen met "kunnen" zijn gedekt. Supabase: `auth.sessions` heeft een kolom `ip`, en het logboek in de database is optioneel. Nuance: het logboek zelf noteert het IP-adres maar bij sommige gebeurtenissen. Vercel: IP-adres en systeemgegevens van bezoekers, en verwerking in de Verenigde Staten. De pagina over Runtime Logs is niet opnieuw nagekeken. OQ-04 blijft open.

### Schoolregels en tests

- **Schoolregels:** gevolgd. Geen `null`, `never` of `as`, kleuren uit `colors.ts`, UI met primitives, API-calls alleen in de services.
- **Checkbox:** rij van 56 hoog, rol, label en stand aanwezig.
- **Tests:** niets verzwakt of verwijderd. Bestaande tests vinken alleen het vakje aan. Er is geen test die N43 of N44 kon vinden: dat is inhoud.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npm run test:unit` en `node --test tests/*.test.mjs` | 111 van 111 en 98 van 98 |
| `npx expo export -p web`, naar een tijdelijke map | Geslaagd |
| Cypress op die export: `consent`, `regression`, `account` | 9, 23 en 9, allemaal geslaagd |
| Tijdelijke test voor N46 | Bevestigd: Enter werkt, spatie niet. Staat niet in de repo |
| `register-database.cy.ts`, de andere Cypress-tests en een toestel | Niet uitgevoerd |

### Hercontrole van N43 tot N50 (ronde 1)

- **Datum:** 28 december 2026
- **Advies:** **geslaagd**. Geen blokkerende punten meer. Story_013 AC1 is nu gehaald

| # | Status | Nagekeken |
| --- | --- | --- |
| N43 delen met groepen | **Opgelost** | De zin klopt met `unselectedGroupIds` in `toevoegen.tsx`: alles staat aan tot je het uitzet |
| N44 bestaande accounts | **Opgelost** | De tekst zegt dat het vakje er in een oudere versie niet was |
| N45 ML Kit | **Opgelost** | Beeld blijft op het toestel, en Google krijgt gegevens over het toestel en de werking: beide staan in de [voorwaarden](https://developers.google.com/ml-kit/terms) en de [uitleg over gegevens](https://developers.google.com/ml-kit/android-data-disclosure) van ML Kit |
| N46 spatiebalk | **Opgelost** | `src/utils/spacebarPress.ts`: één wissel per druk, ook bij ingedrukt houden. `preventDefault` houdt het scrollen tegen. React Native Web reageert zelf alleen op Enter, dus er is geen dubbele wissel. Op native geeft de functie geen props |
| N47, N48, N49 teksten | **Opgelost** | De drie zinnen kloppen met migratie 001 en 005, OQ-01 en `toFriendlyError` |
| N50 geen controle op de server | **Aanvaard** | Staat bij de beperkingen in `README.md` |

**Uitgevoerd:** tsc (alleen de bekende TS2307-fouten), unit tests 111 van 111, `primitives.test.mjs` 15 van 15, webexport, Cypress `consent` 10 en `regression` 23, allemaal geslaagd. Een tijdelijke test bevestigde voor N46: geen scroll, één wissel. Native is gelezen in de code, niet getest op een gsm.

## Story_014: instellingen en weergave in zwart-wit (deel 2)

- **Datum:** 28 december 2026
- **Bekeken:** alle nog niet gecommitte wijzigingen van deel 2, naast Story_014 en hoofdstuk 7 van `design.md`. Ook de webexport, met schermafdrukken van elk scherm in de drie weergaven, op 100 en op nagebootste 200 % letters
- **Advies:** **herwerken**, voor één klein punt (N51). De rest van de story is in orde. Intussen opgelost, zie de hercontrole hieronder

### Blokkerend

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N51 | **Een langere naam bij "Nu actief" is op web links afgekapt, in elke weergave en met gewone letters.** "Bartholomeus" wordt "artholomeus" en "Brouwerijcafé" verliest zijn eerste letter. Vroeger stond er een nette "…". Door `numberOfLines` weg te halen is één lang woord breder dan de 72 van het vak. Het steekt dan aan beide kanten uit, en de scrollrij knipt links af. Dat is tegen AC7 en AC10. Op Android breekt het woord waarschijnlijk wel af, maar dat is niet getest | `src/components/ActiveFriends.tsx`, de twee `Text` in `styles.friend` | Geef elke tekst de volle breedte van het vak, bijvoorbeeld in een `View` met `alignSelf: 'stretch'`, zodat het woord afbreekt. Voeg een Cypress-test toe met een naam van 12 tekens of meer |

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N52 | Middel | **Het formulier "Nieuw bier" schuift op web opzij bij "Alcohol %".** Het invoerveld is 224 breed in een vak van 84. Zodra je typt, schuift de kaart en valt het begin van de labels weg ("Naam" wordt "am"). Het gebeurt ook in Normaal en komt uit code die al bestond. Met letters van 200 % past "10,5" ook op een gsm waarschijnlijk niet: er blijft ongeveer 44 over | `src/components/primitives/InputField.tsx`, stijl `input`; `app/(app)/toevoegen.tsx`, rij met "Stijl" en "Alcohol %" | `minWidth: 0` op `input`. Zet de twee velden onder elkaar bij `useIsLargeText` |
| N53 | Middel | **"Nodig vrienden uit met" is bij 200 % rechts afgekapt** in de nabootsing op web. Het tekstblok mag er niet krimpen. Op Android kan het anders uitvallen | `app/(app)/groepen/[id].tsx`, `flex={isLargeText ? undefined : 1}` | Zet bij grote letters de tekst en "Kopieer" in een `Stack` onder elkaar, zoals bij het codeveld |
| N54 | Klein | **De focusrand van de ronde knop loopt dwars door de knop.** Hij volgt het vak van de tab, terwijl de knop er bovenuit steekt. De focus is wel te zien | `src/components/primitives/NavItem.tsx`, variant `fab` | Teken de `FocusRing` rond de knop zelf, met ronding 32 |
| N55 | Klein | **Bij 200 % valt "@ Je stamcafé" over het bierglas** op login. Het is versiering, er gaat geen informatie verloren | `src/components/LoginHero.tsx` | Laat het label onder het glas komen, of toon het glas niet bij grote letters |

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| AC1 | In orde. Vijf tabs, Profiel blijft actief. De Android-terugknop is alleen in de code gelezen |
| AC2 | In orde. Meteen zichtbaar, ook in de tabbalk. Dat velden op een ander scherm blijven staan, en de statusbalk, is alleen in de code gelezen |
| AC3, AC9 | In orde. Een bewaarde keuze geldt bij de start, ook op login. Uitloggen en verwijderen wissen ze niet (code gelezen). Een foute of geweigerde opslag geeft geen crash (unit tests). Op web geen flits: elk beeld bij de start was wit in Zwart op wit |
| AC4 | In orde. Kleur zat alleen in foto's en camerabeeld. Geen doorzichtigheid, schaduw of onzichtbare tekst. Ook laden, leeg, fout, offline, melding, uitgeschakeld en bezig. De scanfases zijn op web nagebootst |
| AC5 | In orde |
| AC6 | In orde. QR-code zwart op wit, foto's in kleur |
| AC7 | **Niet gehaald** door N51. N52 en N53 horen hier ook bij |
| AC8 | In orde. Geen enkele knop op de bekeken schermen is kleiner dan 48 bij 48 of zonder naam. TalkBack is niet getest |
| AC10 | In orde, behalve N51. De andere verschillen staan in `design.md` of in de summary |

- **Grote letters in `ChoiceCard`, `MemberRow` en `HotspotCard`:** opnieuw bekeken bij 200 %. Niets afgekapt.
- **Privacyzin over de weergave:** klopt met `displayService.ts` en met uitloggen en verwijderen.
- **Schoolregels:** gevolgd. Geen `null`, `never` of `as`, opslag alleen in de services, kleuren alleen uit `src/theme`. De twee kleuren in `public/index.html` worden door een test bewaakt.
- **Tests:** geen bestaande test verzwakt of verwijderd. De controle op zwart en wit zoekt niet naar afgekapte tekst, daarom vond ze N51 niet.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de bekende TS2307 (25) |
| `npm run test:unit` en `node --test tests/*.test.mjs` | 133 van 133 en 104 van 104 |
| `npx expo export -p web`, naar een tijdelijke map | Geslaagd |
| Tijdelijke Cypress-proef: 13 scenario's, 3 weergaven, 2 lettergroottes | 78 van 78 zonder fout in zwart-wit. N51, N53 en N55 komen uit de afdrukken |
| Extra proef voor focus, start en zoekfout | Geslaagd, behalve "Nieuw bier" bij 200 %: daar kon Cypress niet in een veld typen. Dat scherm is dus niet bij 200 % bekeken |
| De Cypress-tests uit de repo en een toestel | Niet uitgevoerd |

De proef met 200 % gebruikt een tijdelijk aangepaste webexport. Ze bewijst niet hoe Android grote letters toont.

### Hercontrole van N51 tot N55 (ronde 1)

- **Datum:** 28 december 2026
- **Bekeken:** alleen de wijzigingen van deze ronde
- **Advies:** **geslaagd**. Geen blokkerende punten meer. AC7 is gehaald op web, op een gsm nog te testen

| # | Status | Nagekeken |
| --- | --- | --- |
| N51 "Nu actief" | **Opgelost** | Een naam van 16 tekens en een lang café breken af binnen het vak, op 100 en 200 %. De nieuwe test meet de plaats van de letters zelf, in de drie weergaven |
| N52 "Nieuw bier" | **Opgelost** | "10,5" past en niets schuift opzij, op 100 en 200 %. Bij grote letters staan de velden onder elkaar. Nieuwe test aanwezig |
| N53 "Nodig vrienden uit met" | **Opgelost** | Bij 200 % loopt de tekst door en staat "Kopieer" eronder. Er is geen test voor, want een browser kent geen grote letters |
| N54 focus op de ronde knop | **Opgelost** | Een cirkel rond de knop. De focusrand van de andere knoppen en tabs is dezelfde code gebleven |
| N55 login | **Opgelost** | Bij grote letters is het glas weg. In Normaal op 100 % is login ongewijzigd |

**Uitgevoerd:** tsc (alleen TS2307), unit tests 133 van 133, `node --test` 104 van 104, webexport, en schermafdrukken in een aparte browser op een eigen poort. Cypress is niet gedraaid, want de tester gebruikt het. De 200 % is nagebootst op web.


## Story_015 en afronding van Story_013: Nederlands, Frans en Engels (deel 3)

- **Datum:** 28 december 2026
- **Bekeken:** de niet-gecommitte wijzigingen, de drie vertaalbestanden volledig, en de webexport
- **Advies:** **geslaagd met opmerkingen**. Los N56 en N57 best op vóór de commit

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N56 | Middel | **"Tes coordonnées" betekent in het Frans meestal "je contactgegevens".** In de privacytekst lijkt het zo dat de plaatsnaamdienst je adres of telefoonnummer krijgt | `src/i18n/fr.json`, `privacy.where.places` en `privacy.data.location` | "Il reçoit alors les coordonnées GPS de ta position." en "… : les coordonnées GPS et parfois un nom de lieu." |
| N57 | Middel | **Een onbekend adres toont het Engelse standaardscherm van expo-router**, ook in het Nederlands en Frans: "Unmatched Route", "Page could not be found.", "Go back", "Sitemap". Dit bestond al, maar BR-56 vraagt dat alles vertaald is | `app/+not-found.tsx` ontbreekt | Maak dit scherm met `EmptyState` en een knop naar Home. NL: "Pagina niet gevonden" / "Dit adres bestaat niet." / "Naar Home". FR: "Page introuvable" / "Cette adresse n'existe pas." / "Vers l'accueil". EN: "Page not found" / "This address does not exist." / "Go to Home" |
| N58 | Klein | **"le 1 févr. 2026" is fout Frans.** De eerste dag van de maand is "1er" | `src/i18n/index.ts`, `formatLocalDate` | Alleen in het Frans `.replace(/^1 /, '1er ')`. Pas de verwachting "1 janv. 2026" in `language.cy.ts` aan |
| N59 | Klein | **Na een keuze op login is de focus weg.** De kaart sluit en op web gaat de focus naar de pagina zelf. Wie een toetsenbord gebruikt, begint opnieuw bovenaan. TalkBack is niet getest | `src/components/LanguagePicker.tsx`, `onPressOption` | Zet de focus terug op de taalknop |
| N60 | Klein | **Bij 200 % valt "@ Ton café préféré" over de score** in de kaart op login. Het is versiering en de schermlezer slaat ze over | `src/components/LoginHero.tsx` | Zet score en label bij grote letters onder elkaar |
| N61 | Klein | **"Saturday night" op zaterdag om 1 uur 's nachts** is voor Engelstaligen de avond erna | `src/i18n/en.json`, `time.night` | "Early {{day}}" |
| N62 | Klein | **Minder natuurlijk Frans** | `src/i18n/fr.json` | `score.outOfFive`: "{{score}} étoiles sur 5", zoals bij de hotspot. `errors.emailInvalid`: "Cette adresse e-mail n'est pas valide." `errors.*Invalid`: "… un des champs n'est pas valide." `scan.aim`: "Pointe ton appareil photo vers le code QR de ton ami." |

### Acceptatiecriteria van Story_015

| Criterium | Oordeel |
| --- | --- |
| AC1, AC9 | In orde. Alleen de eerste toesteltaal telt, zoals BR-54 zegt. `nl-BE`, `fr-BE`, Duits, een lege lijst en een ongeldige of onleesbare waarde zijn getest. De taal wordt gelezen vóór het eerste scherm |
| AC2, AC3 | In orde. Velden, vinkje, rating en staande meldingen blijven en wisselen mee. De keuze blijft na herladen, uitloggen en verwijderen |
| AC4 | In orde: geen Nederlands gevonden in de code of op de bekeken schermen. N57 toont Engels |
| AC5 | In orde, behalve N58. In het Frans is 0 enkelvoud |
| AC6 | In orde. VERWIJDER, SUPPRIMER en DELETE komen uit één sleutel, ook in de privacytekst |
| AC7 | In orde. Een sleutel weggehaald in een kopie buiten de repo: de test faalt voor elke taal apart. Voor Frans en Engels faalt ook tsc |
| AC8 | In orde in de code en op web. TalkBack is niet getest |
| AC10 | In orde |

### Nagekeken en in orde

- **Nederlandse teksten:** automatisch vergeleken met HEAD. Alleen de taalzinnen zijn nieuw, en "Je keuze blijft" werd "Je keuzes blijven", zoals in `design.md`.
- **Aanspreking:** overal "tu" en "you". "Nous" is alleen de app zelf.
- **Privacytekst (Story_013, AC5):** de taalkeuze klopt met `languageService.ts`. De drie talen zeggen hetzelfde, behalve N56.
- **Vergelijken en bewaren:** de code vergelijkt op sleutels, niet op vertaalde tekst. Er gaat geen vertaalde tekst naar de database. "Onbekend" ontstaat pas op het scherm.
- **Namen met `$t(...)` of `{{...}}`** worden letterlijk getoond.
- **Zonder `Intl.PluralRules`** werkt i18next zonder crash en zonder melding in de console (nagebootst in Node, niet op Hermes).
- **Pakketten:** alleen de drie toegelaten. `expo-localization` 16.0.1 is de versie van SDK 52. `locales` in `app.json` werkt daar alleen op iOS, zoals de summary zegt.
- **Bestaande tests:** niet verzwakt. In `display.cy.ts` komt er één Tab bij voor de taalkeuze. `photo-service.test.mjs` controleert nu de letterlijke zin in plaats van een constante. Dat de zin over de camera op het scherm komt, bewaakt deze test niet meer.
- **Schoolregels, README en CHANGELOG:** in orde.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de bekende TS2307 |
| `npm run test:unit` en `node --test tests/*.test.mjs` | 187 van 187 en 104 van 104 |
| `npx expo export -p web`, naar een tijdelijke map | Geslaagd |
| `language`, `display` en `consent` in Cypress, op een kopie | 31, 28 en 10 geslaagd. De andere specs zijn niet gedraaid |
| Schermafdrukken op 360 px | 12 schermen in het Frans en Engels, en in het Frans in Wit op zwart bij 200 % |

De 200 % is nagebootst op web. De tabbalk is daarin niet te beoordelen, want de nabootsing negeert de grens van 1,2. Niet bekeken: het scanscherm, de camera- en locatiemeldingen op het scherm (alleen de teksten gelezen), Storybook en een toestel.

### Hercontrole van N56 tot N62 (ronde 1)

- **Datum:** 28 december 2026
- **Bekeken:** alleen de wijzigingen van deze ronde, in de code
- **Advies:** **geslaagd**. Geen blokkerende punten en geen nieuwe bevindingen

| # | Status | Nagekeken |
| --- | --- | --- |
| N56 "coordonnées GPS" | **Opgelost** | Op beide plaatsen in de Franse privacytekst |
| N57 onbekend adres | **Opgelost** | `app/+not-found.tsx` gebruikt de primitives en vertaalde sleutels. De knop vervangt het adres, dus terug gaat niet opnieuw naar de fout. Wie niet ingelogd is, komt op login. Tests in drie talen en in zwart-wit |
| N58 "1er" | **Opgelost** | Alleen in het Frans en alleen voor dag 1. 11 en 21 blijven gelijk, met een test |
| N59 focus op login | **Opgelost op web** | De focus gaat naar de taalknop en die blijft met Tab bereikbaar. De titel van "Account verwijderen?" gebruikt dezelfde functie en werkt nog zoals voorheen. TalkBack is niet getest |
| N60 login bij grote letters | **Opgelost** | Score en label staan onder elkaar in de gewone opbouw, dus ze kunnen niet meer overlappen. Op 100 % blijven de stijlen gelijk |
| N61 "Early Saturday" | **Opgelost** | Met een test |
| N62 Frans | **Opgelost** | De voorgestelde teksten zijn overgenomen |

**Uitgevoerd:** tsc (alleen TS2307), unit tests 191 van 191, `node --test` 104 van 104, en de webexport. Er is geen browser of Cypress gestart, want de tester gebruikt die. De nieuwe Cypress-tests zijn gelezen, niet gedraaid. Geen bestaande test is verzwakt: "1 janv." werd "1er janv." door N58.


## Story_016 en Story_017: profielfoto en groepsbanner (deel 4)

- **Datum:** 28 december 2026
- **Bekeken:** alle niet-gecommitte wijzigingen en nieuwe bestanden op `profielfoto-groepsbanner`, naast ADR006 en `design.md` hoofdstuk 8
- **Advies:** **geslaagd met opmerkingen**. Los N63 en N64 op vóór de commit

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N63 | Belangrijk | **Eén hangende upload blokkeert de hele wachtrij.** React Native zet op Android geen tijdslimiet op aanvragen. Scenario: de maker kiest een banner, het netwerk valt stil zonder fout, hij gaat terug en verwijdert zijn account. `deleteAllMyPhotos` wacht dan op die upload: "Je account wordt verwijderd. Sluit de app niet." blijft staan, zonder knop om te annuleren. Ook elke volgende foto wacht mee. Hangt de profielfoto zelf, dan blijven "Uitloggen", "Account verwijderen" en "Annuleren" uit. Alleen de app herstarten helpt | `src/services/photoService.ts:152` (`afterOtherPhotoChanges`) en `:256` (`deleteAllMyPhotos`) | Breek de aanvragen van een fotowijziging echt af na bijvoorbeeld 60 seconden, zodat de wachtrij verder gaat en de gewone foutmelding komt. Alleen stoppen met wachten volstaat niet: een late upload kan dan na het opruimen toch aankomen. Voeg een test toe met een upload die nooit antwoordt |
| N64 | Belangrijk | **Profiel geeft een fout in de console bij elk bezoek.** `loadAvatar` geeft een Promise terug, `useLoadOnFocus` geeft die door aan `useFocusEffect`, en die meldt dan met `console.error`: "An effect function must not return anything besides a function". In een ontwikkelbuild op Android komt dat als foutmelding in beeld. In een productiebuild is er geen gevolg. TypeScript ziet dit niet, want `() => void` aanvaardt ook een Promise | `src/hooks/useLoadOnFocus.ts:15`, opgeroepen in `app/(app)/profiel.tsx:46` | In de hook: `useCallback(() => { load(); }, [load, reconnectCount])`. Dan kan geen enkel scherm dit nog fout doen |
| N65 | Klein | **`photo-banner-database.cy.ts` ruimt niet altijd op.** (a) Mislukt een taak in `after`, bijvoorbeeld de eerste (`readBannerPath`) door een netwerkfout, dan stopt de rest: de profielfoto's komen niet terug en de testgroep blijft staan. (b) Mislukt `before` vóór `isTest2InTestgroep`, dan is `wasMember` nog `false` en haalt `after` test2 uit Testgroep, ook als hij lid was | `cypress/e2e/photo-banner-database.cy.ts:18` en `:47-64` | (a) Zet elke stap in een eigen `after`, of laat één taak alles proberen en pas op het einde falen. Zet de profielfoto's eerst terug. (b) Begin met `undefined` en herstel het lidmaatschap alleen als het gelezen is |
| N66 | Klein | **Geen test in de repo bewaakt BR-67 en AC6 van Story_017.** Dat de banner leeg wordt bij een nieuwe maker, is alleen nagekeken met een los script buiten de repo. De echte-databasetest doet dat niet. Wie de trigger later breekt, merkt niets. Ook dat een late lading van het groepsdetail of de lijst geen oude banner terugzet, heeft geen test. Voor de profielfoto bestaat die wel | `cypress/e2e/photo-banner-database.cy.ts`, `cypress/e2e/group-banner.cy.ts` | Voeg een test toe met een wegwerpaccount als maker, of zet deze controle als manuele stap in het testplan. Voeg voor de late lading een test toe zoals in `profile-photo.cy.ts` |

### Nagekeken en in orde

- **008:** zelf uitgevoerd op een lokale wegwerpdatabase, na 001 tot 006: 19 van 19 controles.
  - Een lid, buitenstaander of bezoeker zonder login wijzigt niets. Een buitenstaander leest niets, ook niet na het verlaten van de groep.
  - Een maker kan geen vreemd pad instellen. Een groepsnaam die gelijk is aan een pad opent niets.
  - Twee keer uitvoeren werkt, ook met een oude foute rij. `delete_own_account` geeft de groep door met een lege banner.
  - De triggerfunctie is niet rechtstreeks aan te roepen.
- **Live PWA:** `main` schrijft deze kolommen niet, leest lege tekst als "geen foto" en maakt al links voor profielfoto's.
- **Volgorde:** uploaden, bewaren, dan pas wissen. Bij nul rijen, een netwerkfout na het bewaren en een andere gebruiker verdwijnt nooit een foto die nog in gebruik is. Bij twee toestellen tegelijk kan een los bestand achterblijven. Dat is aanvaard (AF-05).
- **Verouderde state:** late antwoorden en een andere gebruiker of groep overschrijven niets. Een vervallen link geeft de letter of het icoon.
- **Tonen:** rond, met één letter als terugval, op Profiel, Home, in de feed en bij de leden. De banner staat op detail en lijst. Alleen de maker ziet knoppen.
- **Links:** één aanvraag per scherm. Toevoegen en joinen vragen er geen.
- **Privacytekst:** elke gewijzigde zin klopt met de code, en de drie talen zeggen hetzelfde. De zinnen over de banner kloppen pas na 008.
- **Schoolregels:** geen `null`, `never` of `as` zonder reden in de nieuwe code, buiten `as const`, dat al in de repo voorkwam. API-calls staan in `src/services`.
- **Bestaande tests:** niet verzwakt, alleen nagebootste pakketten en testgegevens aangevuld.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de bekende TS2307 |
| `npm run test:unit` en `node --test tests/*.test.mjs` | 241 van 241 en 110 van 110 |
| `npx expo export -p web`, naar een tijdelijke map | Geslaagd |
| 008 op PGlite, met nagebootste `auth` en `storage` | 19 van 19. Het script stond er al van development; gelezen en opnieuw gedraaid |

N63 en N64 zijn gevonden door de code te lezen, ook die van React Native en expo-router. Ze zijn niet nagespeeld op een toestel. Niet gedraaid: Cypress, een echt toestel, TalkBack en 008 op de echte Supabase.

### Hercontrole van N63 tot N66 (ronde 1)

- **Datum:** 28 december 2026
- **Bekeken:** de wijzigingen van deze ronde, en de code van `supabase-js` 2.118.0, `storage-js` en React Native 0.76 waar ze op steunen
- **Advies:** **geslaagd met opmerkingen**. N63 tot N66 zijn opgelost. Los N67 op vóór de commit

| # | Status | Nagekeken |
| --- | --- | --- |
| N63 hangende upload | **Opgelost** | Elke netwerkaanvraag van een fotowijziging stopt na 60 s (upload) of 30 s (de rest), en de wachtrij loopt verder. Getest met de echte Supabase-client en een netwerk dat nooit antwoordt. Laden, het posten van een rating en `delete_own_account` zelf hebben geen limiet. Dat was al zo |
| N64 Promise in `useFocusEffect` | **Opgelost** | De hook geeft niets meer terug, voor elk scherm |
| N65 opruimen van de databasetest | **Opgelost** | Eén taak probeert elke stap en meldt pas op het einde een fout. Wat vooraf niet gelezen is, blijft zoals het is |
| N66 ontbrekende tests | **Opgelost in de code, nog niet bewezen** | Nieuwe tests voor de overdracht en voor een late lading van detail en lijst. De overdrachttest slaat zichzelf over tot 008 uitgevoerd is. Ik heb deze Cypress-tests gelezen, niet gedraaid |

**`photoChangeClient.ts`**

| Vraag | Oordeel |
| --- | --- |
| Juiste token | In orde. Elke aanvraag leest het token opnieuw bij de gewone client, die het zo nodig vernieuwt. Na uitloggen vertrekt de aanvraag zonder login en weigert de database. Na een wissel van gebruiker geldt het token van de nieuwe gebruiker. De plaats ligt vast op de vorige, dus RLS weigert. Dit volgt uit de code; vernieuwen en wisselen hebben geen eigen test |
| Tweede sessie of verversing | In orde. Met `accessToken` maakt Supabase geen tweede auth-client, dus geen opslag en geen timer |
| Tokens in logs | In orde. Mislukt het lezen van de sessie, dan logt Supabase hoogstens de fout, zonder token |
| Afbreken in RN 0.76 en op web | In orde volgens de code. RN heeft `AbortController`, en `AbortSignal.timeout` wordt terecht niet gebruikt. Niet nagespeeld op een toestel |
| Oude foto te vroeg weg | In orde. Ze verdwijnt alleen als het nieuwe pad zeker bewaard is |
| Bewaarde foto toch gewist | **Niet uitgesloten**, zie N67 |

**Nieuwe bevinding**

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N67 | Belangrijk | **Een afgebroken bewaring kan later toch lukken, terwijl de app de nieuwe foto al gewist heeft.** Afbreken stopt de app, niet zeker de server. Scenario: het netwerk valt stil tijdens het bewaren, de app breekt af na 30 s, en het netwerk komt terug. Het herlezen ziet nog het oude pad, de app wist de nieuwe foto, en daarna verwerkt de database de wijziging alsnog. Het pad wijst dan naar een gewist bestand: de gebruiker ziet de letter of het icoon, en de oude foto is niet meer gekoppeld. De kans is klein, maar de limiet maakt ze groter. ADR006 kiest zelf: een los bestand is beter dan een kapotte foto | `src/services/photoService.ts`, `savePhotoPath`. De test "een afgebroken bewaring volgt de herleesregel" in `tests/unit/photoTimeout.test.ts` legt dit gedrag nu vast | Wis de nieuwe upload alleen als de server de wijziging echt weigerde, dus met een antwoord. Zonder antwoord blijft ze staan, ook als het herlezen het oude pad toont. Laat `savePath` daarvoor doorgeven of er een antwoord was. Pas de tests en ADR006 aan. Een afgebroken **upload** mag wel gewist worden, want daar verwijst nog niets naar |

**Uitgevoerd:** tsc voor de app (alleen TS2307) en voor Cypress (geen fouten), unit tests 251 van 251, `node --test` 110 van 110, en de webexport. Niet gedraaid: Cypress, een toestel en 008 op de echte Supabase. N67 komt uit de code en is niet nagespeeld.

### N67 na de hercontrole

**Opgelost** volgens de aangepaste ADR006. `savePhotoPath` wist de nieuwe upload alleen als de database echt weigert. Zonder duidelijk antwoord blijft het bestand staan. Nagelezen door de coördinator van deze opdracht, niet door de reviewrol. De tests staan in `storedPhoto.test.ts` en `photoTimeout.test.ts`.

## Story_018 tot Story_022: feedback van testers (deel 1)

- **Datum:** 28 december 2026
- **Bekeken:** `git diff 2dcc572..80f400c`, naast de epic "Feedback van testers" en `design.md` hoofdstuk 9
- **Advies:** **aanpassen vóór deel 2**. Los N68 en N69 op

### Blokkerend

| # | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- |
| N68 | **De Android-terugknop zit vast in een lus.** Door `backBehavior="history"` onthoudt de app elk bezocht scherm, maar sommige terugknoppen gaan *vooruit* met `navigate`. (a) Profiel, Instellingen, terug: Profiel. Nog eens terug: weer Instellingen, dan weer Profiel, zonder einde. (b) Hotspot, dan tab Home: terug gaat naar het café, daar is geen vorig scherm meer, dus `useGoBack` navigeert naar Home, en terug opent weer het café. De app verlaten lukt zo nooit. (c) Na het posten of sluiten gaat terug op Home naar het lege formulier in plaats van uit de app. Vroeger verliet terug op Home altijd de app | `app/(app)/_layout.tsx:81`, `app/(app)/instellingen.tsx:25`, `src/hooks/useGoBack.ts:8`, `app/(app)/toevoegen.tsx:293` en `:298` | Instellingen gebruikt `useGoBack` (`router.back()`). Home vangt de Android-knop op en verlaat de app met `BackHandler.exitApp()`. Dat lost (a), (b) en (c) op en houdt `history` voor Story_023. Test de volgorde van schermen met de echte `TabRouter`: Cypress ziet de Android-knop niet |
| N69 | **Na het joinen van een groep ontbreken ratings in de feed op Home (BR-77).** `mergeRefreshed` plakt de oude lijst achter het nieuwe begin, maar die oude lijst kent de nieuwe groep niet. Scenario: Home toont 10 ratings van Alfa, alles geladen. Je wordt lid van Beta met 50 ratings en gaat terug naar Home. Eindigt het nieuwe begin op een rating van Alfa, dan volgen alleen de oude van Alfa en is `nextCursor` leeg: "Meer laden" verdwijnt en de oudere ratings van Beta zijn onbereikbaar tot je de lijst omlaag trekt. Met meer dan 20 van Alfa ontstaat een gat in het midden. Er staat geen melding bij | `src/utils/feedPages.ts:8`, opgeroepen in `app/(app)/index.tsx` (`load`) en `app/(app)/cafe/[id].tsx` (`load`) | Behoud de rest alleen als de groepen achter de feed dezelfde zijn als bij de vorige lading. Anders `show` zonder `keepRest`. Voeg een test toe: Home laden, een groep erbij, terug naar Home, en alles is te bereiken |

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N70 | Klein | **Een trage post werkt door nadat je weg bent.** Tijdens het bewaren blijven de tabs werken. (a) Ga je naar een groep, dan springt de app bij het antwoord plots naar Home. (b) Log je intussen uit, dan blijft de melding in de store staan. Wie daarna inlogt, ook een ander account, ziet "opgeslagen" | `app/(app)/toevoegen.tsx:290`, `src/state/useRatingToastStore.ts` | Navigeer alleen als Toevoegen nog in beeld is. Zet de melding alleen klaar als dezelfde gebruiker nog ingelogd is |
| N71 | Klein | **De test voor AC5 bewijst het laatste deel niet.** "Ook Meer laden van de vorige keuze komt er niet meer bij" vertraagt die aanvraag niet. Het antwoord is er wellicht al vóór de tik op de andere chip, dus de test kan slagen zonder de controle op `choice` in `useRatingFeed` | `cypress/e2e/feeds.cy.ts`, test "AC5: wie snel van chip wisselt" | Vertraag de aanvraag met `or` bijvoorbeeld 1 seconde, en wacht daarna langer dan die seconde |

### Nagekeken en in orde

- **Late antwoorden:** `requestId`, `latestFilter` en `choice` houden een vorige chip tegen. Een ander café of een andere groep krijgt een nieuw scherm (`key`).
- **Cursor:** ruwe tijd plus id, met één rij extra. Een nieuwe of verwijderde rating geeft geen dubbel of gat, behalve bij N69.
- **Alleen mijn groepen:** feed, café, gemiddelde en aantal filteren zelf op `group_id`, naast RLS. Een eigen, niet gedeelde rating komt er niet in.
- **Fouten:** wat er stond, blijft staan. Mislukt alleen de feed, dan blijft de groep staan.
- **`ExpandableText`:** meet met `onLayout`, dat op Android en web werkt. De meetkopie is op beide verborgen voor de schermlezer.
- **`TopBeerRow`:** breedte, einde en terugscrollen kloppen, ook met één kaart en grote letters.
- **Schoolregels en vertalingen:** geen `null`, `never` of `as` zonder reden in de nieuwe app-code. API-calls staan in `src/services`. De drie talen zijn volledig. Zwart-wit gebruikt de themakleuren.
- **Aangepaste tests:** niet verzwakt. Ze volgen Story_019 en Story_021.

### Uitgevoerde controles

N68 en N69 zijn nagespeeld met een los script buiten de repo, met de geïnstalleerde `TabRouter` (7.6.4) en de echte `mergeRefreshed`. N70 en N71 komen uit de code. Niet gedraaid: unit tests, Cypress, tsc, de webexport en een toestel. De tester draait de tests apart.

## Story_023 en Story_024, en hercontrole van N68 tot N71 (deel 2)

- **Datum:** 28 december 2026
- **Bekeken:** `git diff cddd763..51188b6`
- **Advies:** **geslaagd met opmerkingen**. Niets blokkeert deel 3. Los N72 en N73 op vóór het einde

### Hercontrole

| # | Status | Nagekeken |
| --- | --- | --- |
| N68 terugknop in een lus | **Opgelost** | Nagespeeld met de echte `TabRouter`: Instellingen, detail na detail, een tabknop tijdens een detail, en topbier, detail, Home, ander topbier. Alles eindigt op Home en verlaat daar de app. `exitApp` staat alleen op Home en alleen zolang Home in beeld is. Er blijft één zeldzaam geval, zie N74 |
| N69 gat na het joinen | **Opgelost** | Andere groepen geven een nieuwe lijst, en een "Meer laden" dat nog liep telt dan niet |
| N70 trage post | **Opgelost** | Geen sprong uit een ander scherm. Een ander account ziet de melding niet |
| N71 test van AC5 | **Opgelost** | De aanvraag van "Meer laden" is nu 1,5 seconde vertraagd, en de test wacht 2 seconden |

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N72 | Belangrijk | **Na het verversen van een groepspagina op web is de lijst met groepen niet meer te bereiken via de app.** De Stack van Groepen kent dan alleen die ene groep. Scenario: ververs `/groepen/<id>`, tik op Home, tik op Groepen (de groep staat er) en tik op de pijl. `canGoBack()` is waar door de tabs, dus je belandt op Home in plaats van op Groepen. Opnieuw proberen geeft hetzelfde. Vóór deze ronde ging de pijl altijd naar Groepen (Story_002, AC4). De bestaande test tikt meteen na het openen op de pijl en ziet dit niet | `app/(app)/groepen/[id].tsx:56`, `src/utils/backNavigation.ts:12` | Zet voor de groep `router.dismissTo('/groepen')` terug, voor de pijl en de Android-knop. Dat blijft binnen de Stack en geeft geen lus. Voeg dit scenario toe aan `safe-area.cy.ts` |
| N73 | Belangrijk | **TalkBack leest minder voor op de kaarten dan vroeger.** De kop van de kaart is nu één knop, en haar label vervangt alle tekst erin. In de feed vallen stijl, café, groep en tijdstip weg, in Mijn ratings ook de rang en de datum. De groep staat ook niet op het detailscherm. Bij een topper ontbreekt het aantal ratings | `src/components/OpenRatingButton.tsx:28`, `src/components/TopBeerCard.tsx:32` | Geef de zichtbare details mee in het label, bijvoorbeeld de regel met stijl, café en groep, en het tijdstip. Test dat het label het café bevat |
| N74 | Klein | **Een rechtstreekse link naar Instellingen geeft op Android nog een lus.** Terug opent Profiel met `replace`, maar bij tabs blijft Instellingen dan in de geschiedenis: Profiel, terug, Instellingen, terug, Profiel. De unit test drukt maar één keer op terug en mist dit. Alleen via een link van buiten de app | `src/utils/backNavigation.ts:14`, `tests/unit/backNavigation.test.ts`, test "een link rechtstreeks" | Laat Instellingen zonder vorig scherm naar Home gaan, zoals de andere schermen. Druk in de test door tot de app sluit |

### Nagekeken en in orde

- **Toegang:** het detail filtert niet zelf op groepen, maar RLS geeft alleen eigen of gedeelde ratings. Geen toegang, verwijderd en een ongeldig id geven dezelfde tekst.
- **Vorige rating of gebruiker:** een ander id is een nieuw scherm, late antwoorden tellen niet, en uitloggen breekt de tabs met hun gegevens af.
- **Topper en lijst:** dezelfde functie, dezelfde groepen en het begin van Home. Staat Home langer dan een dag open zonder te laden, dan geldt nu min 7 dagen en kan de lijst afwijken. Dat is de gedocumenteerde keuze.
- **Niet gevonden, fout en offline:** alleen een geldig antwoord zonder rij is "niet gevonden". Een netwerkfout of verlopen sessie geeft "Opnieuw proberen". Wat er stond, blijft staan.
- **Kaarten:** geen knop in een knop. De reviewtekst is geen knop en geen stop voor de Tab-toets. TalkBack kan hem volgens de code wel als gewone tekst lezen.
- **Terugkeren:** de lijst blijft bestaan en ververst zonder skelet, dus ook de scrollpositie blijft.

**Uitgevoerd:** een los script buiten de repo met de echte `TabRouter` en `StackRouter`, voor N68, N72 en N74. De rest komt uit de code. Niet gedraaid: unit tests, Cypress, tsc, de webexport en een toestel met TalkBack.

## Story_025 en Story_026, en hercontrole van N72 tot N74 (deel 3)

- **Datum:** 28 december 2026
- **Bekeken:** `git diff 69b1c25..7d65695`, en de code van `auth-js` 2.118.0
- **Advies:** **geslaagd met opmerkingen**. Los N75 op vóór de testers. De likes en `009_likes.sql` zijn in orde

### Hercontrole

| # | Status | Nagekeken |
| --- | --- | --- |
| N72 groep na verversen | **Opgelost** | Groep en scanner gaan met `dismissTo` altijd naar de lijst. De nieuwe test volgt het scenario |
| N73 label voor TalkBack | **Opgelost** | Stijl, café, groep, tijdstip, plaats en datum staan in het label, en bij een topper het aantal |
| N74 lus via Instellingen | **Opgelost** | Zonder vorig scherm opent Home. De test drukt door tot de app sluit, voor elk scherm met deze terugknop |

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N75 | Middel | **Een traag antwoord op "uitleg gezien" zet de login van de vorige gebruiker terug.** Supabase leest eerst de sessie en schrijft ze na het antwoord opnieuw weg, zonder na te kijken of ze nog geldt. Scenario: Anna sluit de uitleg op een traag netwerk en logt uit vóór het antwoord. Dan staat haar login weer op het toestel. Logde Bert intussen in, dan toont de app zijn naam, maar gaan de aanvragen met het account van Anna: hij ziet haar ratings en kan in haar naam posten. Het is tijdelijk, want uitloggen trekt de sessie ook op de server in: ten laatste als haar token vervalt, wordt Bert uitgelogd. De kans is klein. Vernieuwt het token net tijdens het bewaren, dan kan ook een gewone gebruiker later uitgelogd worden | `src/services/authService.ts:168` (`markIntroSeen`), opgeroepen in `src/hooks/useIntro.ts:55` | Bewaar dit zonder de sessie aan te raken: in `src/services` een gewone `PUT` naar `/auth/v1/user` met het huidige token en een tijdslimiet. De gebruiker nakijken vóór de aanvraag volstaat niet. Voeg een test toe met een antwoord dat pas na opnieuw inloggen komt |
| N76 | Klein | **Een hangende aanvraag blokkeert één hartje.** Valt het netwerk stil zonder fout, dan blijft de rating in `saving` staan. Verder tikken doet niets en er komt geen melding, tot de aanvraag toch stopt of de app herstart. Zelfde oorzaak als N63 | `src/state/useLikeStore.ts:62`, `src/services/likeService.ts` (`saveLike`) | Breek het bewaren na bijvoorbeeld 15 seconden af met `abortSignal`. Dan springt het hartje terug met de gewone melding |
| N77 | Klein | **De uitleg noemt het hartje ook als 009 niet uitgevoerd is.** Er zijn dan nergens hartjes, wat botst met AC5. Wie de uitleg al zag, krijgt ze later niet vanzelf opnieuw | `app/(app)/uitleg.tsx:22` | Geen code nodig: voer `009_likes.sql` uit vóór de testers deze versie krijgen. Zet dat in het eindverslag |

### Nagekeken en in orde

- **009, rechten:** RLS op lezen, geven en weghalen volgt de zichtbaarheid van de rating. Alleen in eigen naam, `anon` heeft geen rechten en niemand kan een like wijzigen. Een onbekende en een verborgen rating geven dezelfde weigering, want RLS komt vóór de sleutelcontroles. Een dubbele like toont alleen je eigen gegevens.
- **009, herhalen en omgeving:** een tweede keer uitvoeren behoudt de likes. `delete_own_account` blijft gelijk: likes van en op het account verdwijnen via `cascade`. Bestaande tabellen en regels wijzigen niet. De sleutelkeuze voor de live PWA test de coördinator apart.
- **Snel tikken en late antwoorden:** één bewaring per rating tegelijk. Een vraag van vóór of tijdens het bewaren telt niet meer. Een ander account begint leeg.
- **Zonder tabel en boven 1000 likes:** de likes zitten in een aparte vraag, dus de feed blijft werken, zonder hartjes of melding. Aantallen en namen lezen door voorbij 1000 rijen.
- **Uitleg:** sluit niemand op, ook niet na een link of verversen. Mislukt het bewaren, dan komt ze pas bij een volgende start terug. Elk account krijgt zijn eigen uitleg.
- **Verse `getUser`:** een netwerkfout logt niet uit. Alleen een sessie die op de server beëindigd is, doet dat.
- **Metadata:** de app stuurt alleen `seen_intro`. Supabase voegt samen, dus de naam blijft staan.
- **Privacytekst:** klopt in de drie talen met de code, ook over "Onbekend" en over een like weghalen. De datum is 29 december, zoals in het ontwerp.
- **Hartje:** vol of leeg, en het label zegt wat een tik doet. Dus ook zonder kleur te herkennen.

**Uitgevoerd:** een los script buiten de repo met de echte Supabase-client en een nagebootst netwerk. Het toonde dat de sessie van N75 terugkomt, na uitloggen en na inloggen met een ander account, en dat `getUser` offline niet uitlogt. De rest komt uit de code. Niet gedraaid: 009 op een database, unit tests, Cypress, tsc, de webexport en een toestel.

## Hercontrole van N75 en N76, en Story_027 (deel 4, laatste review)

- **Datum:** 29 december 2026
- **Bekeken:** `git diff b433b95..5045aa6`. Daarna `752c1cc..5045aa6`: de bestaande tests, en `src` en `app` op de schoolregels
- **Advies:** **geslaagd met opmerkingen**. Niets houdt de oplevering tegen

| # | Status | Nagekeken |
| --- | --- | --- |
| N75 oude login terug | **Opgelost** | De metadata gaat met een gewone aanvraag, die de sessie op het toestel niet leest of schrijft na het antwoord. `refreshSession` na een naamswijziging gooit een laat antwoord weg als er intussen iemand anders inlogt. De tests spelen dit na met de echte Supabase-client, na uitloggen en met een ander account |
| N76 hangende like | **Opgelost** | Na 15 seconden stopt de aanvraag en springt het hartje terug met de melding. Bewaarde de server de like toch, dan geeft een nieuwe tik geen fout: een dubbele like telt als gelukt, en een like weghalen die al weg is ook. Na de volgende lading klopt het hartje sowieso |
| N77 uitleg zonder 009 | **Open, geen code** | Loïc voert `009_likes.sql` uit vóór de testers deze versie krijgen |

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N78 | Opgelost op 29 december | **De nieuwe naam kan kort bij een ander account staan.** Uitloggen kan terwijl de naam nog bewaard wordt, en dat kan nu tot ongeveer 30 seconden duren. Logt Bert in die tijd in, dan toont de app hem de nieuwe naam van Anna, tot een herstart. Alleen de weergave is fout: zijn login en gegevens blijven van hem | `src/state/useAuthStore.ts:106` (`updateUsername`) | Onthoud het id vóór het bewaren, en wijzig de naam alleen als dezelfde gebruiker er nog is |

### Nagekeken en in orde

- **Token:** staat alleen in de `Authorization`-header naar Supabase. Het komt niet in een log, foutmelding of URL.
- **Instellingen:** opent de gevraagde kaart één keer en sluit de andere. De vraag staat alleen in het geheugen, dus herladen opent niets.
- **Bestaande tests:** geen enkele verwijderd zonder vervanging of verzwakt. Aangepast zijn alleen controles waarvan het gedrag bewust wijzigde: de hotspot, `/details/1`, Home na het posten, de privacydatum en de Tab-volgorde. De nagebootste database filtert nu strenger.
- **Schoolregels:** geen `never`, en geen Supabase of `fetch` buiten `src/services`. De enige nieuwe `null` is `useRef<ScrollView>(null)`, zoals React het vraagt en zoals al in de code stond. De enige nieuwe `as` is een `as const` in een lijst die al bestond.

**Uitgevoerd:** de unit tests van de uitleg, de likes, de profielkaart en de eisen. Niet gedraaid: Cypress, de volledige tests, tsc, de webexport, 009 op een database en een toestel.

## Story_028, Story_029 en de inlogpagina (review achteraf)

- **Datum:** 29 december 2026
- **Moment:** deze review gebeurde **achteraf**. De code stond al op `main`, was automatisch getest en door Loïc op gsm getest
- **Bekeken:** `ef8a6c4` (Story_028), `39fbf2b` (Story_029) en `8d307c2` (stamcafé weg op de inlogpagina), en de bestanden zoals ze nu zijn
- **Advies:** **geslaagd met opmerkingen**. Niets houdt de oplevering of een Android-build tegen

### Blokkerend

Geen.

### Niet-blokkerend

| # | Ernst | Bevinding | Waar | Voorstel |
| --- | --- | --- | --- | --- |
| N79 | Klein | **Na het joinen kan de feed op Home de nieuwe groep missen.** Scenario: word lid van een groep, ga naar Home en tik op "Week" terwijl Home nog ververst. De feed laadt dan met de oude lijst groepen. Het antwoord van Home brengt de nieuwe groep wel mee, maar zijn feed telt niet meer, want de periode is anders. De toppers tonen de nieuwe groep dus wel en de feed niet, tot je een andere periode kiest, ververst of terugkomt | `app/(app)/index.tsx:80` (`load`) en `:98` (`loadFeed`) | Is de periode intussen anders en zijn de groepen niet dezelfde, laad de feed dan opnieuw met de groepen uit het antwoord |
| N80 | Klein | **In de PWA sluit de terugknop van de browser de pop-up met leden niet, maar verlaat hij de pagina.** De pop-up luistert op web alleen naar Escape. Op een gsm met de PWA kom je met "terug" dus op Groepen. Was het vorige scherm een andere tab, dan blijft de groep bestaan en blijft de pop-up over die tab staan. In de Android-app is dit in orde | `src/components/PopUp.tsx:27`, `app/(app)/groepen/[id].tsx:252` | Sluit de pop-up als het scherm uit beeld gaat, met `useFocusEffect` |
| N81 | Klein | **De knop naar boven bedekt onderaan een deel van de laatste rating.** Op Ratings staat de score rechts. Zonder review of locatie valt het onderste deel van de laatste score onder de knop, en verder scrollen kan niet. Berekend uit de maten: de score staat 51 tot 75 van de onderrand, de knop 16 tot 64. Ook de rechterrand van "Meer laden" ligt eronder, maar die knop blijft bruikbaar | `src/components/primitives/Screen.tsx:76` en `:102` | Geef de inhoud met `showScrollTop` onderaan ongeveer 80 ruimte |
| N82 | Klein | **Op een computer zijn niet alle toppers met de muis te bereiken.** De pijl is weg (AC3) en de schuifbalk is verborgen. Passen de kaarten niet naast elkaar, dan helpt alleen een touchpad, Shift met het muiswiel of de Tab-toets. Alleen op web. Op een gsm veeg je gewoon | `src/components/TopBeerRow.tsx:27` | Toon de schuifbalk op web, of aanvaard dit als gevolg van AC3 |
| N83 | Klein | **De schermlezer noemt de perioden selectievakjes.** Er kan er maar één aan staan, en nergens hoor je waarvoor "Dag" of "Week" dient. De filterchips per groep hadden dezelfde rol, dus dit is niet nieuw | `src/components/ChoiceChip.tsx:32`, `app/(app)/index.tsx:177` | Gebruik `radiogroup` met een label en `radio`, zoals bij de sterren in `StarRating` |
| N84 | Klein | **`ScrollTopButton` is de enige primitive zonder Storybook-story.** Ze ontbreekt ook in `index.ts` | `src/components/primitives/ScrollTopButton.tsx` | Voeg een story en de export toe. Dat is het nuttigst vóór het indienen, want `CLAUDE.md` beschrijft de primitives met stories |
| N85 | Klein | **Niet alles van AC5 is getest.** De test van de knop naar boven opent Home, een groep en Ratings, maar geen café of topper. De knop is ook niet getest in zwart-wit, en N79 heeft geen test. In de code staat de knop wel op alle vijf de schermen | `cypress/e2e/feeds.cy.ts:211` | Voeg het café, een topper en één zwart-witweergave toe |
| N86 | Klein | **De documenten lopen achter.** `development-summary.md` heeft geen deel over Story_028, Story_029 en de inlogpagina. Deze review steunt daarom op de commits, `stories.md` en `test-results.md`. `design.md` noemt `LoginHero` nog, dat verwijderd is | `development-summary.md`, `design.md:703` | Vul de summary kort aan, en noteer in het ontwerp dat `LoginHero` weg is. **Opgelost op 29 december 2026** in `design.md` en `development-summary.md` |

### Acceptatiecriteria

| Criterium | Oordeel |
| --- | --- |
| Story_028 AC1 tot AC3, AC5 | In orde |
| Story_028 AC4 | In orde in de Android-app. In de PWA, zie N80 |
| Story_029 AC1 en AC2 | In orde. Zeldzaam geval na het joinen, zie N79 |
| Story_029 AC3, AC4 en AC6 | In orde. Gevolg van AC3 op een computer, zie N82 |
| Story_029 AC5 | In orde op de vijf schermen. Zie N81 en N85 |
| `8d307c2` | Geen story. `LoginHero` en de vertaling zijn volledig weg uit de code |

### Nagekeken en in orde

- **Grenzen en tijdzone:** de periode telt 1, 7, 30 of 365 keer 24 uur terug vanaf nu, precies op de grens inbegrepen. De vraag gaat in UTC, dus de tijdzone en het zomeruur spelen geen rol. "Dag" is de laatste 24 uur en niet vandaag, zoals AC1 zegt. De klok van het toestel bepaalt "nu".
- **"Meer laden":** houdt de periode en gaat verder na de laatste rating. De grens schuift intussen op, maar dat geeft geen gaten of dubbels.
- **Snel wisselen:** de feed wordt eerst leeg. Een laat antwoord of een laat "Meer laden" van een andere periode telt niet.
- **Leeg en fout:** een lege periode heeft een eigen tekst. Een fout geeft "Opnieuw proberen" voor de gekozen periode.
- **Na posten of liken:** Home laadt bij het terugkomen opnieuw met de gekozen periode. Wat te oud werd, verdwijnt dan. Likes zitten apart en hangen niet af van de periode.
- **Pop-up op Android:** de terugknop roept `onRequestClose` op en sluit alleen de pop-up. De titel krijgt de focus van TalkBack, en de achtergrond is geen stop. Loïc meldde test 110 in orde.
- **Potlood:** alleen als de groep geladen is en jij de maker bent. Tijdens het wijzigen is het weg.
- **QR-code:** kleiner, maar de lichte rand is nog ruim 4 blokjes. Loïc meldde het scannen in orde (test 109).
- **Vertalingen:** alle nieuwe teksten staan in het Nederlands, Frans en Engels. Ongebruikte sleutels zijn weg.
- **Zwart-wit:** de pop-up krijgt een vol vlak met rand en de knop naar boven een rand van 2. Een gekozen periode heeft ook een vinkje.
- **Schoolregels:** geen `never`, geen API-calls buiten `src/services` en geen losse kleuren. De enige nieuwe `null` is de ref in `Screen`, met de reden erbij. De enige nieuwe `as` is `as const`, dat al in de repo voorkwam. Alle nieuwe knoppen zijn minstens 48 hoog, met een label en een rol.
- **Bestaande tests:** niet verzwakt. Weg of vervangen zijn alleen de controles van de pijl en de filterchips, die bewust verdwenen.

### Uitgevoerde controles

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de bekende TS2307, 25 keer |
| `npx vitest run` | 375 van 375 geslaagd |
| `node --test`, alle bestanden behalve `web-bundle.test.mjs` | 110 van 110 geslaagd |

N79 tot N83 komen uit het lezen van de code en zijn niet nagespeeld in de app. Niet gedraaid: Cypress, Storybook, de webexport, `web-bundle.test.mjs`, een build en een toestel.

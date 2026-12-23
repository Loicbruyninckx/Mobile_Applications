# Code review: bierapp-native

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

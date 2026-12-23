# Testresultaten: bierapp-native

- **Geslaagd:** uitgevoerd en in orde. **Gefaald:** uitgevoerd en niet in orde. **Niet getest:** niet uitgevoerd.
- "Automatisch" draait op de computer. Het bewijst niet dat iets op een echte gsm werkt.

## Story_001: Ingelogd blijven na een herstart (taak 1)

- **Datum:** 23 december 2026, code van commit `c4a1af6`
- **Stand:** automatisch alles geslaagd, op toestel nog niets getest. De story is nog niet volledig aangetoond.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 herstart | Geslaagd | Niet getest | `secure-session.test.mjs`: nieuwe start van de app leest de sessie |
| AC2 grote sessie | Geslaagd | Niet getest | Zelfde test: lengtes rond de grens van een stuk, met emoji. Een kortere sessie laat geen oude stukken achter |
| AC3 deel ontbreekt | Geslaagd | Niet getest | Zelfde test: elk stuk en het aantal, telkens ontbrekend en onleesbaar. Loginscherm, en opnieuw inloggen lukt |
| AC4 uitloggen | Geslaagd | Niet getest | Zelfde test: de opslag is leeg en na een herstart ben je uitgelogd |
| AC5 offline gestart | Geslaagd | Niet getest | Zelfde test, met de store erbij: vanzelf weer ingelogd nadat het netwerk terug is |
| AC6 web | Geslaagd | Niet van toepassing | `login.cy.ts`, test 1a |
| Android-build | Bundel en versiecontrole geslaagd | Niet getest | `npx expo export -p android`, `npx expo install --check`. Geen EAS-build uitgevoerd |
| Geen microfoon of achtergrondlocatie | Geslaagd | Niet getest | Beide staan op "remove" in het berekende manifest |

`tests/secure-session.test.mjs` is nieuw: 7 van 7 geslaagd. De test gebruikt de echte adapter, Supabase-client en store. SecureStore, AppState en het netwerk zijn nagebootst.

## Story_002: Alles zichtbaar naast notch, statusbalk en toetsenbord (taak 2)

- **Datum:** 23 december 2026, code van commit `c4a1af6`
- **Stand:** automatisch geslaagd wat op web te testen is, op toestel nog niets getest. De story is nog niet volledig aangetoond.
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 niets onder een systeembalk | Geslaagd | Niet getest | `safe-area.cy.ts`: zeven schermen met een nagebootste zone van 40 boven en 24 onder |
| AC2 geen dubbele ruimte | Geslaagd | Niet getest | Zelfde test, bovenaan op de zeven schermen en onderaan op login en de tabbalk |
| AC3 toetsenbord op Toevoegen | Niet getest | Niet getest | Alleen de indeling is getest: in een venster van 380 hoog kan je een review typen en "Post rating" aantikken. Er was geen echt toetsenbord |
| AC4 Android-terugknop | Niet getest | Niet getest | Alleen de knop op het scherm is getest, 4 van 4 geslaagd. Beide knoppen gebruiken dezelfde functie |
| AC5 web op 360 px | Geslaagd | Niet van toepassing | Schermafbeeldingen van voor (`2f43b8e`) en na (`c4a1af6`): 8 schermen, 0 pixels verschil |

Nieuw in `safe-area.cy.ts` zijn 3 tests voor een klein scherm: Toevoegen, login en registreren, en de laatste kaart op Mijn ratings. **Tegenproef:** op de code van voor Story_002 falen 6 van de 9 tests, op de huidige code geen.

## Controles voor beide stories (DoD)

| Controle | Resultaat |
| --- | --- |
| Cypress op de webbuild | 17 van 17 geslaagd: login 3, rate-beer 2, join-group 3, safe-area 9. Daarmee is N5 uit de code review uitgevoerd |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx expo export -p web` | Geslaagd |

- `rate-beer.cy.ts` en `join-group.cy.ts` draaiden op de echte database, alleen met de testaccounts. Ze ruimen hun eigen ratings en lidmaatschap op.
- De nieuwe test voor login en registreren faalde eerst soms: hij scrolde voordat de nagebootste veilige zone er was. Dat was een fout in de test, niet in de app. Na de aanpassing slaagde hij 12 keer op rij.

## Defecten

Geen nieuwe defecten gevonden.

## Risico's

- Niets is op een Android-toestel getest. SecureStore, het toetsenbord, de terugknop en de echte notch zijn dus niet bewezen.
- N3 uit de code review staat nog open: het manifest vraagt ook opslagtoestemmingen en `SYSTEM_ALERT_WINDOW`.
- Na offline starten met een verlopen token duurt het herstel lang: in de test ongeveer 85 seconden in totaal.

## Zelf te testen op toestel

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 1 | Log in, veeg de app weg en open ze opnieuw | Meteen Home (S1 AC1) | Niet getest |
| 2 | Log uit, veeg de app weg en open ze opnieuw | Loginscherm (S1 AC4) | Niet getest |
| 3 | Log in, sluit de app en wacht ruim 1 uur. Open in vliegtuigmodus, wacht op het loginscherm en zet internet aan | Binnen ongeveer 2 minuten vanzelf op Home (S1 AC5) | Niet getest |
| 4 | Open login, Home, Toevoegen, Mijn ratings, Groepen, een groep en Profiel | Niets onder de statusbalk, notch of navigatiebalk, geen dubbele lege strook (S2 AC1, AC2) | Niet getest |
| 5 | Typ een review op Toevoegen | Het veld blijft zichtbaar en "Post rating" is bereikbaar (S2 AC3) | Niet getest |
| 6 | Log in en registreer met het toetsenbord open | Elk veld en de knop zijn bereikbaar | Niet getest |
| 7 | Open een groep vanaf Groepen en vanaf de hotspot op Home, en gebruik telkens de Android-terugknop | Je komt op Groepen (S2 AC4) | Niet getest |
| 8 | Bekijk de toestemmingen in de app-info van Android | Geen microfoon, geen locatie "altijd toestaan" | Niet getest |

## Story_003: Een foto uit de galerij bij een rating (taak 3)

- **Datum:** 23 december 2026, code van commit `db0e935`
- **Stand:** automatisch alles geslaagd, ook de afscherming in de **echte Supabase**. Op toestel nog niets getest. De story is nog niet volledig aangetoond.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 posten en tonen | Geslaagd | Niet getest | `photo-privacy.cy.ts`: de eigenaar ziet de foto in Mijn ratings en de feed, een groepsgenoot in de feed |
| AC2 verwijderen | Geslaagd | Niet getest | `photo.cy.ts`, ook tijdens een trage upload (B1 uit de review) |
| AC3 buitenstaander | Geslaagd | Niet van toepassing | `photo-privacy.cy.ts`: met het juiste pad krijgt test2 geen link en geen bestand. Zonder login ook niet |
| AC4 vreemd pad in eigen rating | Geslaagd | Niet van toepassing | Zelfde test, en de eigen rating toont geen foto |
| AC5 geen gps | Geslaagd op web | Niet getest | Zelfde test: het bestand in Supabase heeft geen Exif-blok. Op Android verkleint andere code de foto |
| AC6 toestemming geweigerd | Geslaagd, nagebootst | Niet getest | Zie Story_004 AC3. De galerij vraagt geen toestemming |
| AC7 annuleren | Geslaagd | Niet getest | `photo.cy.ts`, `photo-service.test.mjs` |
| AC8 upload mislukt | Geslaagd | Niet getest | `photo.cy.ts`, `photo-service.test.mjs` |
| AC9 rating mislukt | Geslaagd | Niet van toepassing | Zelfde tests |
| AC10 foto niet te laden | Geslaagd | Niet getest | `photo.cy.ts` |

Ook geslaagd in de echte Supabase: uploaden in of verwijderen uit andermans map (BR-10), een foto zonder groep (BR-09) en geen nieuwe toegang na het verlaten van de groep. Alleen het delen laten mislukken is getest met een nagebootste Supabase.

- **Nieuw:** `photo-privacy.cy.ts` (6 tests) en 2 tests in `photo.cy.ts`: een foto vervangen, en alleen het delen mislukt.
- `photo-privacy.cy.ts` gebruikt alleen test1 en test2, en verwijdert zijn eigen ratings en foto's. test2 speelt na elkaar buitenstaander en groepsgenoot, dus er waren twee accounts en geen drie.

## Story_004: Een foto maken met de camera (taak 3)

- **Datum:** 23 december 2026, code van commit `db0e935`
- **Stand:** de schermlogica is geslaagd met een nagebootste camera. De echte camera is niet getest. De story is nog niet volledig aangetoond.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 foto maken | Geslaagd, nagebootst | Niet getest | Tijdelijke test en `photo-service.test.mjs`: de vraag komt pas na de tik, daarna voorbeeld, verwijderen en posten |
| AC2 vervangen | Geslaagd, nagebootst | Niet getest | Tijdelijke test: alleen de camerafoto wordt geüpload |
| AC3 camera geweigerd | Geslaagd, nagebootst | Niet getest | Tijdelijke test: uitleg, posten zonder foto en de galerij werken. "Open instellingen" staat er alleen als vragen niet meer kan |
| AC4 camera sluiten | Geslaagd, nagebootst | Niet getest | Tijdelijke test: de bestaande foto en het formulier blijven staan |
| AC5 web | Geslaagd | Niet van toepassing | `photo.cy.ts` |

De tijdelijke test (6 van 6) draaide op een kopie van de webbuild waarin "Maak foto" aan stond en de toestemming nagebootst was. Hij staat niet in de repo.

## Controles voor Story_003 en Story_004 (DoD)

| Controle | Resultaat |
| --- | --- |
| Cypress op een verse webbuild | 37 van 37 geslaagd: photo 12, photo-privacy 6, safe-area 9, fonts 2, login 3, rate-beer 2, join-group 3 |
| `node --test` | `photo-service` 11 van 11, `secure-session` 7 van 7 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx expo export` voor web en Android | Geslaagd. Geen EAS-build uitgevoerd |
| Fotoknoppen (DoD-3) | Minstens 48 hoog, met label en rol |

Twee nieuwe tests faalden bij de eerste run. De test voor vervangen gebruikte twee keer dezelfde foto: een fout in de test. De andere toonde bevinding T1.

## Bevindingen bij Story_003 en Story_004

Geen enkel criterium gefaald. Wel twee opmerkingen:

| # | Bevinding | Ernst | Voorstel |
| --- | --- | --- | --- |
| T1 | **Wie de groep verlaat, kan een foto die hij al gedownload had nog even ophalen.** De cache van Supabase geeft ze terug, hoewel de leesregels ze weigeren. Gemeten tot 75 seconden na het verlaten. De cache-instelling staat op 1 uur. Een nieuwe link wordt wel meteen geweigerd, en de app gebruikt alleen links. Wie de foto nooit mocht zien, krijgt ze niet | Laag | **Aanvaard door Loïc op 23 december 2026**, net als het risico voor links in ADR002. Kijk bij Story_009 na of een verwijderde foto ook zo lang blijft |
| T2 | `cypress/e2e/fonts.cy.ts` geeft 3 typefouten met `npx tsc --noEmit -p cypress/tsconfig.json`. De gewone typecheck slaat `cypress/` over. De tests zelf slagen | Laag | Meenemen in Story_011 |

**Risico's:** de camera, het verkleinen op Android en de echte toestemmingen zijn niet bewezen. Uit de review blijven N3, N6 en N8 tot N12 open. N10 (grote foto's) en N12 (groep uitvinken tijdens het posten) zijn hier niet getest.

### Zelf te testen op toestel (taak 3)

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 13 | Tik op "Maak foto", geef toestemming, maak een foto staand en een liggend, en post ze | De vraag komt pas na de tik. Voorbeeld en geposte foto staan recht, in Mijn ratings en op Home (S4 AC1, S3 AC1) | Niet getest |
| 14 | Kies een galerijfoto, vervang ze door een camerafoto, tik op "Verwijder foto" en post | Telkens één voorbeeld, daarna een rating zonder foto (S4 AC2, S3 AC2) | Niet getest |
| 15 | Sluit de camera en de galerij zonder foto | Niets verandert, geen melding (S4 AC4, S3 AC7) | Niet getest |
| 16 | Weiger de camera één keer en post zonder foto. Weiger daarna nog eens | Eerst uitleg en posten lukt. Daarna werkt "Open instellingen" (S4 AC3, S3 AC6) | Niet getest |
| 17 | Vul alles in met een foto, zet vliegtuigmodus aan en post. Met een development build: open eerst het scherm | Een melding, en het formulier en de foto blijven staan (S3 AC8) | Niet getest |
| 18 | Zet locatie aan in de camera-app, maak daar een foto, post ze via de galerij en download ze uit de bucket `photos` in Supabase | JPEG, hoogstens 1280 breed, geen locatie in de eigenschappen (S3 AC5) | Niet getest |
| 19 | Maak een foto op de hoogste resolutie van je camera-app en post ze via de galerij | De app stopt niet en de foto verschijnt (N10) | Niet getest |
| 20 | Bekijk Home met een tweede account in dezelfde groep | De foto is zichtbaar (S3 AC1) | Niet getest |

## Story_005: Je locatie bij een foto delen of verwijderen (taak 4)

- **Datum:** 23 december 2026, code van commit `8a77608`
- **Stand:** automatisch alles geslaagd, ook de checks en de afscherming in de **echte Supabase**. Op toestel zijn test 21 tot 28 geslaagd, gemeld door Loïc op 23 december 2026. Twee details zijn op toestel niet apart aangetoond, zie Risico's.
- **Database:** `003_rating_location.sql` is uitgevoerd in Supabase. Dat blijkt uit de test: de kolommen en de vijf checks werken.
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 eerst uitleg, dan de vraag | Geslaagd, nagebootst | Geslaagd (21) | `location.cy.ts`: vóór de tik op "Locatie toevoegen" vraagt de app niets aan de browser |
| AC2 locatie zichtbaar, met verwijderknop | Geslaagd, nagebootst | Geslaagd (22) | `location.cy.ts`, `location-service.test.mjs` |
| AC3 locatie verwijderen | Geslaagd, nagebootst | Geslaagd (23) | `location.cy.ts`: de foto gaat mee, de locatie niet |
| AC4 foto verwijderen of vervangen | Geslaagd, nagebootst | Geslaagd voor verwijderen (24), vervangen niet getest | `location.cy.ts`, ook als de oude locatie te laat binnenkomt |
| AC5 weigering, gps uit, time-out | Geslaagd, nagebootst | Geslaagd voor weigering en gps uit (25, 26), time-out niet apart getest | `location.cy.ts` (weigering, time-out), `location-service.test.mjs` (alle drie) |
| AC6 plaatsnaam en juiste plek | Geslaagd | Geslaagd (22) | `location-privacy.cy.ts`: eigenaar en groepsgenoot zien "Leuven", en de link bevat de juiste coördinaten. De kaart zelf is niet geopend |
| AC7 geen plaatsnaam | Geslaagd | Test 27 geslaagd, maar niet gemeld of er een locatie zonder plaatsnaam was | `location-privacy.cy.ts`: gepost via het formulier, coördinaten bewaard, kaartlink klopt |
| AC8 database weigert | Geslaagd | Niet van toepassing | `location-privacy.cy.ts`: 9 ongeldige ratings geweigerd door de juiste check, 5 geldige aanvaard (ook de grenswaarden) |
| AC9 ratings zonder locatie | Geslaagd | Geslaagd (28) | `location-privacy.cy.ts`, `location.cy.ts` |

Ook geslaagd in de echte Supabase (BR-16): een buitenstaander en iemand zonder login krijgen geen rating en geen locatie. Een groepsgenoot krijgt ze niet als de rating niet gedeeld is.

- **Nieuw:** `location-privacy.cy.ts` (7 tests), en in `location.cy.ts` een controle van hoogte, rol en label van de twee locatieknoppen.
- `location-privacy.cy.ts` gebruikt alleen test1 en test2 en ruimt zijn eigen ratings en foto's op. De plek van de browser is nagebootst. De plaatsnaam "Leuven" is rechtstreeks in de database gezet, want op web is er nooit een plaatsnaam.

### Controles voor Story_005 (DoD)

| Controle | Resultaat |
| --- | --- |
| Cypress op een verse webbuild | **51 van 52 geslaagd, 1 gefaald.** Gefaald: de tweede test van `fonts.cy.ts`, zie T3. Daarna 5 keer opnieuw gedraaid en 5 keer geslaagd |
| `node --test` | `location-service` 10 van 10, `photo-service` 11 van 11, `secure-session` 7 van 7 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten. In `cypress/` alleen de 3 fouten van T2 |
| `npx expo export` voor web en Android | Geslaagd. Geen EAS-build uitgevoerd |
| Geen achtergrondlocatie | Staat op "remove" in het berekende Android-manifest |

De groepsgenoottest van AC6 faalde bij de eerste run: hij logde twee keer in binnen één test. Dat was een fout in de test. Na het opsplitsen slaagt hij.

### Bevindingen bij Story_005

Geen enkel criterium gefaald. Wel één opmerking, die niet over de locatie gaat:

| # | Bevinding | Ernst | Voorstel |
| --- | --- | --- | --- |
| T3 | De test "toont de app ook als geen enkel lettertype laadt" (Story_002) faalde 1 keer op 6, met een onafgehandelde "NetworkError" uit de app. De oorzaak is niet onderzocht. Mogelijk vangt de app een mislukt lettertype niet altijd op | Laag | Laten nakijken door `adf-development`, bijvoorbeeld bij Story_011 |

**Risico's:** op toestel niet apart aangetoond: een foto vervangen terwijl de locatie nog laadt (AC4) en een locatie zonder plaatsnaam (AC7). Bij test 27 waren twee uitkomsten goed, en er is niet gemeld welke het was. Beide zijn wel automatisch geslaagd. Het toestel en de Android-versie zijn niet genoteerd.

### Getest op toestel door Loïc (taak 4)

Gebruik een groep met een tweede account. Zet de locatietoestemming van de app vóór test 21 op "Vragen".

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 21 | Kies een foto uit de galerij en tik op "Locatie toevoegen" | Eerst "Je groep ziet waar je bent.", pas na de tik vraagt Android iets (AC1) | Geslaagd |
| 22 | Sta toe, post, en bekijk Home en Mijn ratings. Open de kaart, ook met het tweede account | Je stad of gemeente staat erbij en de kaart toont de juiste plek (AC2, AC6) | Geslaagd |
| 23 | Maak een foto met de camera, tik op "Verwijder locatie" en post | De locatie wordt meteen opgehaald. De rating heeft een foto, geen locatie (AC3) | Geslaagd |
| 24 | Voeg een foto met locatie toe en tik op "Verwijder foto" | Ook het locatieblok verdwijnt (AC4) | Geslaagd |
| 25 | Zet de toestemming terug op "Vragen", weiger, en post | Een melding, en posten lukt zonder locatie (AC5) | Geslaagd |
| 26 | Zet gps uit, kies een foto en post | Binnen ongeveer 10 seconden een melding, geen venster van Google, en posten lukt (AC5) | Geslaagd |
| 27 | Sta locatie toe, zet internet uit en kies een foto. Met een development build: open eerst het scherm | "Locatie toegevoegd" zonder plaatsnaam, of "We vinden je locatie niet." Post met internet aan: "Open in kaart" werkt als er een locatie was (AC7) | Geslaagd |
| 28 | Bekijk je oude ratings | Zoals voorheen, zonder locatieregel (AC9) | Geslaagd |

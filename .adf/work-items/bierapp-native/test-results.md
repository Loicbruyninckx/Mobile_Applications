# Testresultaten: bierapp-native

- **Geslaagd:** uitgevoerd en in orde. **Gefaald:** uitgevoerd en niet in orde. **Niet getest:** niet uitgevoerd.
- "Automatisch" draait op de computer. Het bewijst niet dat iets op een echte gsm werkt.
- **De kolom "Op toestel" is op 29 december 2026 bijgewerkt** met de meldingen van Loïc. Er zijn geen waarnemingen per test genoteerd, en ook niet welke build het was. De automatische resultaten zijn van de datum bij elke story.

## Story_001: Ingelogd blijven na een herstart (taak 1)

- **Datum:** 23 december 2026, code van commit `c4a1af6`
- **Stand:** automatisch alles geslaagd, op toestel nog niets getest. De story is nog niet volledig aangetoond. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 herstart | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 1) | `secure-session.test.mjs`: nieuwe start van de app leest de sessie |
| AC2 grote sessie | Geslaagd | Alleen automatisch getest: een grote sessie is op een gsm niet gericht gemaakt. Test 9 dekt alleen een emoji in de naam | Zelfde test: lengtes rond de grens van een stuk, met emoji. Een kortere sessie laat geen oude stukken achter |
| AC3 deel ontbreekt | Geslaagd | Alleen automatisch getest: een ontbrekend stuk van de sessie is op een gsm niet na te doen | Zelfde test: elk stuk en het aantal, telkens ontbrekend en onleesbaar. Loginscherm, en opnieuw inloggen lukt |
| AC4 uitloggen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 2): het loginscherm na een herstart. Alleen automatisch getest: dat alle delen van de sessie gewist zijn | Zelfde test: de opslag is leeg en na een herstart ben je uitgelogd |
| AC5 offline gestart | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 3) | Zelfde test, met de store erbij: vanzelf weer ingelogd nadat het netwerk terug is |
| AC6 web | Geslaagd | Niet van toepassing | `login.cy.ts`, test 1a |
| Android-build | Bundel en versiecontrole geslaagd | Ok, gemeld door Loïc op 29 december 2026: de preview-build is geïnstalleerd en gebruikt, zie `gsm-tests.md` | `npx expo export -p android`, `npx expo install --check`. Geen EAS-build uitgevoerd. **29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) |
| Geen microfoon of achtergrondlocatie | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 8) | Beide staan op "remove" in het berekende manifest |

`tests/secure-session.test.mjs` is nieuw: 7 van 7 geslaagd. De test gebruikt de echte adapter, Supabase-client en store. SecureStore, AppState en het netwerk zijn nagebootst.

## Story_002: Alles zichtbaar naast notch, statusbalk en toetsenbord (taak 2)

- **Datum:** 23 december 2026, code van commit `c4a1af6`
- **Stand:** automatisch geslaagd wat op web te testen is, op toestel nog niets getest. De story is nog niet volledig aangetoond. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 niets onder een systeembalk | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 4, 12) | `safe-area.cy.ts`: zeven schermen met een nagebootste zone van 40 boven en 24 onder |
| AC2 geen dubbele ruimte | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 4) | Zelfde test, bovenaan op de zeven schermen en onderaan op login en de tabbalk |
| AC3 toetsenbord op Toevoegen | Niet getest | Ok, gemeld door Loïc op 29 december 2026 (test 5) | Alleen de indeling is getest: in een venster van 380 hoog kan je een review typen en "Post rating" aantikken. Er was geen echt toetsenbord |
| AC4 Android-terugknop | Niet getest | Ok, gemeld door Loïc op 29 december 2026 (test 7) | Alleen de knop op het scherm is getest, 4 van 4 geslaagd. Beide knoppen gebruiken dezelfde functie |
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

- Niets is op een Android-toestel getest. SecureStore, het toetsenbord, de terugknop en de echte notch zijn dus niet bewezen. **Bijgewerkt op 29 december 2026:** Loïc meldde test 1 tot 12 als ok.
- N3 uit de code review staat nog open: het manifest vraagt ook opslagtoestemmingen en `SYSTEM_ALERT_WINDOW`.
- Na offline starten met een verlopen token duurt het herstel lang: in de test ongeveer 85 seconden in totaal.

## Zelf te testen op toestel

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 1 | Log in, veeg de app weg en open ze opnieuw | Meteen Home (S1 AC1) | ok, gemeld door Loïc op 29 december 2026 |
| 2 | Log uit, veeg de app weg en open ze opnieuw | Loginscherm (S1 AC4) | ok, gemeld door Loïc op 29 december 2026 |
| 3 | Log in, sluit de app en wacht ruim 1 uur. Open in vliegtuigmodus, wacht op het loginscherm en zet internet aan | Binnen ongeveer 2 minuten vanzelf op Home (S1 AC5) | ok, gemeld door Loïc op 29 december 2026 |
| 4 | Open login, Home, Toevoegen, Mijn ratings, Groepen, een groep en Profiel | Niets onder de statusbalk, notch of navigatiebalk, geen dubbele lege strook (S2 AC1, AC2) | ok, gemeld door Loïc op 29 december 2026 |
| 5 | Typ een review op Toevoegen | Het veld blijft zichtbaar en "Post rating" is bereikbaar (S2 AC3) | ok, gemeld door Loïc op 29 december 2026 |
| 6 | Log in en registreer met het toetsenbord open | Elk veld en de knop zijn bereikbaar | ok, gemeld door Loïc op 29 december 2026 |
| 7 | Open een groep vanaf Groepen en vanaf de hotspot op Home, en gebruik telkens de Android-terugknop | Je komt op Groepen (S2 AC4) | ok, gemeld door Loïc op 29 december 2026. Het deel over de hotspot is vervallen, zie test 97 in `gsm-tests.md` |
| 8 | Bekijk de toestemmingen in de app-info van Android | Geen microfoon, geen locatie "altijd toestaan" | ok, gemeld door Loïc op 29 december 2026 |

## Story_003: Een foto uit de galerij bij een rating (taak 3)

- **Datum:** 23 december 2026, code van commit `db0e935`
- **Stand:** automatisch alles geslaagd, ook de afscherming in de **echte Supabase**. Op toestel nog niets getest. De story is nog niet volledig aangetoond. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 posten en tonen | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 13, 19, 20) | `photo-privacy.cy.ts`: de eigenaar ziet de foto in Mijn ratings en de feed, een groepsgenoot in de feed |
| AC2 verwijderen | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 14) | `photo.cy.ts`, ook tijdens een trage upload (B1 uit de review) |
| AC3 buitenstaander | Geslaagd | Niet van toepassing | `photo-privacy.cy.ts`: met het juiste pad krijgt test2 geen link en geen bestand. Zonder login ook niet |
| AC4 vreemd pad in eigen rating | Geslaagd | Niet van toepassing | Zelfde test, en de eigen rating toont geen foto |
| AC5 geen gps | Geslaagd op web | Ok, gemeld door Loïc op 29 december 2026 (test 18) | Zelfde test: het bestand in Supabase heeft geen Exif-blok. Op Android verkleint andere code de foto |
| AC6 toestemming geweigerd | Geslaagd, nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 16). Dat is de camera, de galerij vraagt geen toestemming | Zie Story_004 AC3. De galerij vraagt geen toestemming |
| AC7 annuleren | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 15) | `photo.cy.ts`, `photo-service.test.mjs` |
| AC8 upload mislukt | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 17, 39) | `photo.cy.ts`, `photo-service.test.mjs` |
| AC9 rating mislukt | Geslaagd | Niet van toepassing | Zelfde tests |
| AC10 foto niet te laden | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 14): een rating zonder foto. Alleen automatisch getest: een foto die niet te laden is | `photo.cy.ts` |

Ook geslaagd in de echte Supabase: uploaden in of verwijderen uit andermans map (BR-10), een foto zonder groep (BR-09) en geen nieuwe toegang na het verlaten van de groep. Alleen het delen laten mislukken is getest met een nagebootste Supabase.

- **Nieuw:** `photo-privacy.cy.ts` (6 tests) en 2 tests in `photo.cy.ts`: een foto vervangen, en alleen het delen mislukt.
- `photo-privacy.cy.ts` gebruikt alleen test1 en test2, en verwijdert zijn eigen ratings en foto's. test2 speelt na elkaar buitenstaander en groepsgenoot, dus er waren twee accounts en geen drie.

## Story_004: Een foto maken met de camera (taak 3)

- **Datum:** 23 december 2026, code van commit `db0e935`
- **Stand:** de schermlogica is geslaagd met een nagebootste camera. De echte camera is niet getest. De story is nog niet volledig aangetoond. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 foto maken | Geslaagd, nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 13, 14) | Tijdelijke test en `photo-service.test.mjs`: de vraag komt pas na de tik, daarna voorbeeld, verwijderen en posten |
| AC2 vervangen | Geslaagd, nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 14) | Tijdelijke test: alleen de camerafoto wordt geüpload |
| AC3 camera geweigerd | Geslaagd, nagebootst | Deels ok, gemeld door Loïc op 29 december 2026 (test 16): uitleg, posten zonder foto en "Open instellingen". Alleen automatisch getest: na een weigering een foto uit de galerij kiezen | Tijdelijke test: uitleg, posten zonder foto en de galerij werken. "Open instellingen" staat er alleen als vragen niet meer kan |
| AC4 camera sluiten | Geslaagd, nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 15) | Tijdelijke test: de bestaande foto en het formulier blijven staan |
| AC5 web | Geslaagd | Niet van toepassing | `photo.cy.ts` |

De tijdelijke test (6 van 6) draaide op een kopie van de webbuild waarin "Maak foto" aan stond en de toestemming nagebootst was. Hij staat niet in de repo.

## Controles voor Story_003 en Story_004 (DoD)

| Controle | Resultaat |
| --- | --- |
| Cypress op een verse webbuild | 37 van 37 geslaagd: photo 12, photo-privacy 6, safe-area 9, fonts 2, login 3, rate-beer 2, join-group 3 |
| `node --test` | `photo-service` 11 van 11, `secure-session` 7 van 7 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx expo export` voor web en Android | Geslaagd. Geen EAS-build uitgevoerd. **29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) |
| Fotoknoppen (DoD-3) | Minstens 48 hoog, met label en rol |

Twee nieuwe tests faalden bij de eerste run. De test voor vervangen gebruikte twee keer dezelfde foto: een fout in de test. De andere toonde bevinding T1.

## Bevindingen bij Story_003 en Story_004

Geen enkel criterium gefaald. Wel twee opmerkingen:

| # | Bevinding | Ernst | Voorstel |
| --- | --- | --- | --- |
| T1 | **Wie de groep verlaat, kan een foto die hij al gedownload had nog even ophalen.** De cache van Supabase geeft ze terug, hoewel de leesregels ze weigeren. Gemeten tot 75 seconden na het verlaten. De cache-instelling staat op 1 uur. Een nieuwe link wordt wel meteen geweigerd, en de app gebruikt alleen links. Wie de foto nooit mocht zien, krijgt ze niet | Laag | **Aanvaard door Loïc op 23 december 2026**, net als het risico voor links in ADR002. Kijk bij Story_009 na of een verwijderde foto ook zo lang blijft |
| T2 | `cypress/e2e/fonts.cy.ts` geeft 3 typefouten met `npx tsc --noEmit -p cypress/tsconfig.json`. De gewone typecheck slaat `cypress/` over. De tests zelf slagen | Laag | Meenemen in Story_011 |

**Risico's:** de camera, het verkleinen op Android en de echte toestemmingen zijn niet bewezen. **Bijgewerkt op 29 december 2026:** Loïc meldde test 13 tot 20 als ok. Uit de review blijven N3, N6 en N8 tot N12 open. N10 (grote foto's) en N12 (groep uitvinken tijdens het posten) zijn hier niet getest.

### Zelf te testen op toestel (taak 3)

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 13 | Tik op "Maak foto", geef toestemming, maak een foto staand en een liggend, en post ze | De vraag komt pas na de tik. Voorbeeld en geposte foto staan recht, in Mijn ratings en op Home (S4 AC1, S3 AC1) | ok, gemeld door Loïc op 29 december 2026 |
| 14 | Kies een galerijfoto, vervang ze door een camerafoto, tik op "Verwijder foto" en post | Telkens één voorbeeld, daarna een rating zonder foto (S4 AC2, S3 AC2) | ok, gemeld door Loïc op 29 december 2026 |
| 15 | Sluit de camera en de galerij zonder foto | Niets verandert, geen melding (S4 AC4, S3 AC7) | ok, gemeld door Loïc op 29 december 2026 |
| 16 | Weiger de camera één keer en post zonder foto. Weiger daarna nog eens | Eerst uitleg en posten lukt. Daarna werkt "Open instellingen" (S4 AC3, S3 AC6) | ok, gemeld door Loïc op 29 december 2026 |
| 17 | Vul alles in met een foto, zet vliegtuigmodus aan en post. Met een development build: open eerst het scherm | Een melding, en het formulier en de foto blijven staan (S3 AC8) | ok, gemeld door Loïc op 29 december 2026 |
| 18 | Zet locatie aan in de camera-app, maak daar een foto, post ze via de galerij en download ze uit de bucket `photos` in Supabase | JPEG, hoogstens 1280 breed, geen locatie in de eigenschappen (S3 AC5) | ok, gemeld door Loïc op 29 december 2026 |
| 19 | Maak een foto op de hoogste resolutie van je camera-app en post ze via de galerij | De app stopt niet en de foto verschijnt (N10) | ok, gemeld door Loïc op 29 december 2026 |
| 20 | Bekijk Home met een tweede account in dezelfde groep | De foto is zichtbaar (S3 AC1) | ok, gemeld door Loïc op 29 december 2026 |

## Story_005: Je locatie bij een foto delen of verwijderen (taak 4)

- **Datum:** 23 december 2026, code van commit `8a77608`
- **Stand:** automatisch alles geslaagd, ook de checks en de afscherming in de **echte Supabase**. Op toestel zijn test 21 tot 28 geslaagd, gemeld door Loïc op 23 december 2026 (OnePlus Nord 3 5G, Android 16). Twee details zijn op toestel niet apart aangetoond, zie Risico's.
- **Database:** `003_rating_location.sql` is uitgevoerd in Supabase. Dat blijkt uit de test: de kolommen en de vijf checks werken.
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 eerst uitleg, dan de vraag | Geslaagd, nagebootst | Geslaagd (21) | `location.cy.ts`: vóór de tik op "Locatie toevoegen" vraagt de app niets aan de browser |
| AC2 locatie zichtbaar, met verwijderknop | Geslaagd, nagebootst | Geslaagd (22) | `location.cy.ts`, `location-service.test.mjs` |
| AC3 locatie verwijderen | Geslaagd, nagebootst | Geslaagd (23) | `location.cy.ts`: de foto gaat mee, de locatie niet |
| AC4 foto verwijderen of vervangen | Geslaagd, nagebootst | Geslaagd voor verwijderen (24). Alleen automatisch getest: vervangen, en een locatie die te laat binnenkomt | `location.cy.ts`, ook als de oude locatie te laat binnenkomt |
| AC5 weigering, gps uit, time-out | Geslaagd, nagebootst | Geslaagd voor weigering en gps uit (25, 26). Alleen automatisch getest: de time-out | `location.cy.ts` (weigering, time-out), `location-service.test.mjs` (alle drie) |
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
| `npx expo export` voor web en Android | Geslaagd. Geen EAS-build uitgevoerd. **29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) |
| Geen achtergrondlocatie | Staat op "remove" in het berekende Android-manifest |

De groepsgenoottest van AC6 faalde bij de eerste run: hij logde twee keer in binnen één test. Dat was een fout in de test. Na het opsplitsen slaagt hij.

### Bevindingen bij Story_005

Geen enkel criterium gefaald. Wel één opmerking, die niet over de locatie gaat:

| # | Bevinding | Ernst | Voorstel |
| --- | --- | --- | --- |
| T3 | De test "toont de app ook als geen enkel lettertype laadt" (Story_002) faalde 1 keer op 6, met een onafgehandelde "NetworkError" uit de app. De oorzaak is niet onderzocht. Mogelijk vangt de app een mislukt lettertype niet altijd op | Laag | Laten nakijken door `adf-development`, bijvoorbeeld bij Story_011 |

**Risico's:** op toestel niet apart aangetoond: een foto vervangen terwijl de locatie nog laadt (AC4) en een locatie zonder plaatsnaam (AC7). Bij test 27 waren twee uitkomsten goed, en er is niet gemeld welke het was. Beide zijn wel automatisch geslaagd.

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

## Story_006: Een groep joinen met een QR-code (taak 5)

- **Datum:** 23 december 2026, code van commit `ad39ead`
- **Stand:** automatisch alles geslaagd, ook het joinen in de **echte Supabase**. De camera was nagebootst. Op toestel nog niets getest. De story is nog niet volledig aangetoond. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 QR-code op het groepsdetail | Geslaagd op web | Ok, gemeld door Loïc op 29 december 2026 (test 30, 36) | `group-qr.cy.ts`. Een QR-lezer (`jsqr`) las `BIERAPP:TEST01` uit een schermafbeelding van Testgroep |
| AC2 pas lid na bevestiging | Geslaagd, camera nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 30, 31) | Tijdelijke test: na de scan staat test2 nog niet in de database, na "Join groep" wel |
| AC3 melding en groep in de lijst | Geslaagd, camera nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 31) | Tijdelijke test: "Je bent lid van Testgroep!", de groep staat er één keer |
| AC4 annuleren | Geslaagd, camera nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 30) | Tijdelijke test: terug op Groepen, geen lid in de database, geen poging |
| AC5 andere QR-code | Geslaagd, camera nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 33) | `group-qr.test.mjs` (15 teksten). Tijdelijke test met 5 teksten: melding, geen poging |
| AC6 onbekende code of al lid | Geslaagd, camera nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 32, 34) | Tijdelijke test en `join-group.cy.ts` (3b, 3c): juiste melding, lidmaatschap ongewijzigd |
| AC7 één bevestiging | Geslaagd, camera nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 31) | Tijdelijke test: 50 meldingen na elkaar en een dubbele tik geven één bevestiging en één poging |
| AC8 cameratoestemming | Geslaagd, nagebootst | Ok, gemeld door Loïc op 29 december 2026 (test 29) | Tijdelijke test en `group-qr.test.mjs`: geen vraag op Groepen, wel bij het openen. Weigeren geeft uitleg en intypen werkt |
| AC9 camera uit, geen tab | Geslaagd, camera nagebootst | Deels ok, gemeld door Loïc op 29 december 2026 (test 35): de camera gaat uit op een andere tab en op de achtergrond. Alleen automatisch getest: dat het scanscherm geen tab is | Tijdelijke test: het camerabeeld verdwijnt op een andere tab en komt terug, de tabbalk houdt 5 knoppen. De app op de achtergrond is niet getest |

Ook geslaagd: een gewoon lid ziet de QR-code (BR-18, `join-group.cy.ts`), geen scanner op web (BR-22, `group-qr.cy.ts`), en in de tijdelijke test een camera die niet start en van tab wisselen tijdens het joinen.

- **De tijdelijke test (10 van 10) staat niet in de repo.** Hij draaide op een kopie van de webbuild waarin het scanscherm aan stond en de camera en de toestemming nagebootst waren. Vijf tests gebruikten de echte Supabase, met test2 en Testgroep. test2 is daarna uit de groep gehaald.
- **Aangepast:** test 3a in `join-group.cy.ts`, zie hieronder.

### Controles voor Story_006 (DoD)

| Controle | Resultaat |
| --- | --- |
| Cypress op een verse webbuild | **53 van 55 geslaagd, 2 gefaald:** test 3a van `join-group.cy.ts` en de tweede test van `fonts.cy.ts` (T3). Na de aanpassing slaagt `join-group.cy.ts` 3 van 3. De hele suite is daarna niet opnieuw gedraaid |
| `node --test` | 34 van 34: `group-qr` 6, `location-service` 10, `photo-service` 11, `secure-session` 7 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten. In `cypress/` alleen de 3 fouten van T2 |
| `npx expo export` voor web en Android | Geslaagd. Geen EAS-build uitgevoerd. **29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) |
| Knoppen op het scanscherm en "Scan QR-code" (DoD-3) | Minstens 48 hoog, met label en rol. Niet nagemeten: "Camera toestaan" |

Test 3a faalde omdat de ledenlijst nu onder de QR-code staat, buiten beeld. De leden waren wel geladen. Dat was een verouderde test, geen fout in de app. De test scrolt nu naar de leden en kijkt ook of de QR-code zichtbaar is.

### Bevindingen bij Story_006

Geen enkel criterium gefaald en geen nieuwe defecten. **T3 kwam terug:** `fonts.cy.ts` faalde opnieuw 1 keer op 6, weer in de volledige run en niet in de 5 losse runs erna. De oorzaak is nog niet onderzocht.

**Risico's:** het echte scannen, de toestemmingsvraag van Android, de camera op de achtergrond en TalkBack zijn niet bewezen. **Bijgewerkt op 29 december 2026:** Loïc meldde test 29 tot 37 als ok.

### Zelf te testen op toestel (taak 5)

Open een groep op je laptop. Log op je gsm in met een ander account, dat nog geen lid is.

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 29 | Trek de cameratoestemming in, open Groepen, tik op "Scan QR-code" en weiger. Tik op "Camera toestaan" en weiger nog eens | De vraag komt pas na de tik. Uitleg, en "Code intypen" werkt. Na de tweede weigering verwijst de uitleg naar je instellingen (AC8) | ok, gemeld door Loïc op 29 december 2026 |
| 30 | Sta de camera toe, scan de code van je laptop en tik op "Annuleren" | "Code herkend" met de juiste code, daarna Groepen zonder die groep (AC1, AC4) | ok, gemeld door Loïc op 29 december 2026 |
| 31 | Scan opnieuw, hou de camera op de code en tik op "Join groep" | Eén bevestiging, dan "Je bent lid van ..." en de groep in je lijst (AC2, AC3, AC7) | ok, gemeld door Loïc op 29 december 2026 |
| 32 | Scan dezelfde code nog eens en bevestig | "Je bent al lid van ...", de groep staat er één keer (AC6) | ok, gemeld door Loïc op 29 december 2026 |
| 33 | Scan de QR-code van een website | "Geen QR-code van Bierapp", zonder knop om te joinen (AC5) | ok, gemeld door Loïc op 29 december 2026 |
| 34 | Maak een QR-code met de tekst `BIERAPP:XXXXXX`, scan ze en bevestig | "Joinen mislukt" en "Deze code bestaat niet." (AC6) | ok, gemeld door Loïc op 29 december 2026 |
| 35 | Open de scanner, ga naar een andere tab en kom terug. Zet daarna de app op de achtergrond | Het groene cameralampje gaat telkens uit. Terug op de scanner werkt de camera weer (AC9) | ok, gemeld door Loïc op 29 december 2026 |
| 36 | Toon de QR-code op je gsm en scan ze met een tweede Android-toestel, als je er een hebt | De code wordt herkend (AC1 op Android) | ok, gemeld door Loïc op 29 december 2026 |
| 37 | Zet TalkBack aan en scan een code | Het resultaat wordt vanzelf voorgelezen | ok, gemeld door Loïc op 29 december 2026 |

## Story_007: Een melding zonder internet (taak 6a)

- **Datum:** 23 december 2026, code van commit `cd632b5`
- **Stand:** automatisch geslaagd op web, ook posten in de **echte Supabase** met een browser die echt offline staat. Alleen het voorlezen (AC7) is niet volledig aangetoond. Op toestel nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 balk op elk scherm | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 38): de balk op elke tab, onder de statusbalk. Alleen automatisch getest: login | `offline.cy.ts`, ook op login. `offline-database.cy.ts` op de vijf tabs. `safe-area.cy.ts` voor de statusbalk |
| AC2 balk weg, één keer herladen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 38): de balk verdwijnt vanzelf. Alleen automatisch getest: dat het scherm precies één keer herlaadt | `offline.cy.ts` telt de aanvragen van Home, Mijn ratings en Groepen |
| AC3 geen balk bij het opstarten | Geslaagd | Alleen automatisch getest: geen gsm-test let op de balk bij het opstarten | `offline.cy.ts` |
| AC4 fout, en alles blijft staan | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 39) | `offline-database.cy.ts`: bier, score, foto, locatie, review en groep. Ook `photo-service.test.mjs` |
| AC5 opnieuw posten geeft één rating | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 39) | `offline-database.cy.ts`: precies 1 rating in Supabase |
| AC6 niets vanzelf verstuurd | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 39) | Zelfde test: 0 ratings in Supabase nadat de verbinding terug is |
| AC7 schermlezer | Deels | Ok, gemeld door Loïc op 29 december 2026 (test 40) | Alleen `role="alert"` en `aria-live` zijn nagekeken. Er draaide geen schermlezer |

**Nieuw:** `offline-database.cy.ts` (2 tests). De test zet de browser offline zoals "Offline" in de Chrome DevTools.

## Story_008: Je gebruikersnaam aanpassen (taak 6b)

- **Datum:** 23 december 2026, code van commit `cd632b5`
- **Stand:** automatisch alles geslaagd, ook in de **echte Supabase**. Op toestel nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".
- **Let op:** `code-review.md` bevat nog geen review van deze story.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 nieuwe naam op Profiel en Home, ook na een herstart | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 41, 42) | `username-database.cy.ts`: ook na herladen, en als de database onbereikbaar is |
| AC2 groepsleden zien de naam | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 41) | Zelfde test: test2 ziet de naam in de feed en bij de leden |
| AC3 te kort of te lang | Geslaagd | Alleen automatisch getest: geen gsm-test met een te korte of te lange naam | `username.cy.ts`, `username.test.mjs`. De database weigert zelf ook 2 en 31 tekens, en aanvaardt 3 en 30 |
| AC4 bezette naam | Geslaagd | Alleen automatisch getest: geen gsm-test met een bezette naam | `username-database.cy.ts`: de naam van test2 met andere hoofdletters. De hoofdletters van je eigen naam wijzigen lukt wel |
| AC5 annuleren | Geslaagd | Alleen automatisch getest: geen gsm-test voor annuleren | `username.cy.ts` |
| AC6 naam van een ander | Geslaagd | Niet van toepassing | `username-database.cy.ts`: buitenstaander, groepsgenoot en iemand zonder login wijzigen 0 rijen |

**Nieuw:** `username-database.cy.ts` (6 tests). De test herstelt de namen, de testrating en het lidmaatschap.

### Zelf te testen op toestel (taak 6a en 6b)

Gebruik voor test 39 en 42 de preview-build.

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 38 | Zet vliegtuigmodus aan, open elke tab en zet hem weer uit. Wissel ook van wifi naar mobiele data | De balk staat onder de statusbalk, verdwijnt vanzelf en blijft niet hangen (S7 AC1, AC2) | ok, gemeld door Loïc op 29 december 2026 |
| 39 | Vul een rating in met foto en locatie, post in vliegtuigmodus, en post opnieuw met internet | Een fout, alles blijft staan, en daarna precies één rating (S7 AC4, AC5, AC6) | ok, gemeld door Loïc op 29 december 2026 |
| 40 | Zet TalkBack aan en ga offline | De balk wordt vanzelf voorgelezen (S7 AC7) | ok, gemeld door Loïc op 29 december 2026 |
| 41 | Wijzig je naam op Profiel, bekijk Home en een groep met een tweede account | Overal de nieuwe naam (S8 AC1, AC2) | ok, gemeld door Loïc op 29 december 2026 |
| 42 | Sluit de app daarna af en open ze in vliegtuigmodus | Na enkele seconden de nieuwe naam (S8 AC1) | ok, gemeld door Loïc op 29 december 2026 |

## Tussencontrole

- **Datum:** 23 december 2026, code van commit `cd632b5`, op een verse webbuild
- **Kort:** geen blokkerende punten. Vier belangrijke punten, waarvan er twee in de code op te lossen zijn.

### Deel A: de gebouwde stories

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten. In `cypress/` alleen de 3 fouten van T2 |
| `node --test`, alle bestanden in `tests/` | 44 van 44: `group-qr` 6, `location-service` 10, `photo-service` 15, `secure-session` 7, `username` 6 |
| Cypress, alles samen (14 bestanden, 78 tests) | **71 geslaagd, 2 gefaald, 5 overgeslagen** |
| Cypress, na het herhalen van wat faalde | **77 geslaagd, 1 wisselvallig** (`fonts.cy.ts`, T3) |

- **`username-database.cy.ts` faalde in zijn voorbereiding**, daardoor zijn de andere 5 tests overgeslagen. Dat was een fout in de nieuwe test: `login.cy.ts` logt uit en dat beëindigt elke sessie van test1. De test logt nu opnieuw in. Daarna samen met `login.cy.ts` gedraaid: 9 van 9. De hele suite is daarna niet nog eens gedraaid.
- **T3 is verklaard.** De test "toont de app ook als geen enkel lettertype laadt" faalde vandaag in beide volledige runs en 1 keer op 10 losse runs. De app geeft de fout **altijd**: blijft de pagina 2 seconden langer open, dan faalt de test 5 keer op 5. Meestal is de test al klaar voor de fout komt. De oorzaak ligt vrijwel zeker bij het pakket `@expo/vector-icons`: elk icoon laadt het lettertype zelf nog eens en vangt een mislukking niet op. Op login staat één icoon en er komt precies één fout. De app blijft bruikbaar, maar zonder iconen. De test is niet aangepast.
- **Nog geen code review:** Story_002, Story_005, Story_006, Story_007 en Story_008.

### Deel B: zal de Android-build werken?

| # | Controle | Resultaat |
| --- | --- | --- |
| 1 | Geneste native pakketten | Eén: `expo-keep-awake` in `node_modules/expo/node_modules`. Het ontbreekt in de autolinking-lijst. Alleen `expo` zelf gebruikt het, en enkel in development: het scherm kan dan uitgaan tijdens het testen. De fout wordt opgevangen. In de productiebundel zit het niet, dus de preview-build mist niets |
| 2 | Pakketten die `app/` en `src/` importeren | Alle staan rechtstreeks in `package.json`. Alle met Android-code staan in de autolinking-lijst, ook `expo-file-system`, `react-native-svg`, `react-native-screens` en `react-native-safe-area-context`. Elke verplichte Expo-module in de Android-bundel hoort bij een gekoppeld pakket |
| 3 | `npx expo install --check` en `npx expo-doctor` | Versies kloppen. Doctor: 17 van 18, alleen het bekende conflict met het script `storybook` |
| 4 | `npm ci --dry-run` | Geslaagd, `package-lock.json` klopt met `package.json` |
| 5 | `npx expo export -p android` | Geslaagd. Ionicons, 3 keer Inter en 2 keer Space Grotesk zitten erin en zijn identiek aan de bronbestanden. De afbeeldingen van de navigatie ook. De app heeft zelf geen vaste afbeeldingen in de code. Het app-icoon komt uit `app.json` en bestaat |
| 6 | Berekend Android-manifest | Camera en locatie staan erin. Microfoon en achtergrondlocatie staan op "remove". Ook aanwezig: opslagtoestemmingen en `SYSTEM_ALERT_WINDOW` (N3) |
| 7 | `eas.json` | `development` en `preview` kiezen elk hun eigen omgeving, en `preview` maakt een `.apk`. Beide omgevingen op EAS hebben de twee Supabase-variabelen. Alleen de namen zijn bekeken, niet de waarden |
| 8 | Stil genegeerde fouten bij het laden | Zie punt 1, 2, 6 en 7 in de tabel hieronder. De andere plaatsen tonen een melding of zijn bewust zo gekozen en beschreven |
| 9 | Native wijzigingen sinds `cad73a0` | Ja, één: commit `2b912cb` (`expo-file-system`). `app.json` en `eas.json` zijn niet gewijzigd. De enige Android-build op EAS is van `2f43b8e`, dus van daarvoor. **Er is nu al een nieuwe development build nodig.** De commits na `2b912cb` vragen geen extra build. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) |

### Punten

| # | Punt | Ernst | Voorstel |
| --- | --- | --- | --- |
| 1 | **Mislukt het laden van je groepen op Toevoegen, dan zegt de app "Je zit nog in geen groep".** Post je dan, dan wordt de rating met niemand gedeeld en zie je toch "Rating opgeslagen!". Nagebootst met internet en een fout van de server | Belangrijk | Een melding met "Opnieuw proberen", en geen "geen groep" tonen zolang de groepen niet geladen zijn (`toevoegen.tsx`). Geen native wijziging |
| 2 | **Mislukken de lettertypes op Android, dan start de app zonder enig spoor.** `useAppFonts` gebruikt de fout alleen om door te gaan. Zo bleef de vorige fout verborgen. Alleen in de code gezien | Belangrijk | Schrijf de fout minstens naar de console (`useAppFonts.ts`). Geen native wijziging |
| 3 | De enige development build is ouder dan `2b912cb` en mist `expo-file-system` | Belangrijk | Een nieuwe development build maken |
| 4 | Vijf stories hebben nog geen code review: 002, 005, 006, 007 en 008 | Belangrijk | `claude --agent adf-code-reviewer` |
| 5 | `expo-keep-awake` ontbreekt in de build. Merkbaar in development, niet in preview | Klein | **Aanvaard door Loïc op 23 december 2026.** Voorstel was: eventueel toevoegen met `npx expo install expo-keep-awake`, zoals bij `expo-file-system`. Doe dat vóór de build, want het is native |
| 6 | T3: een mislukt icoon-lettertype geeft een onafgehandelde fout, en de iconen blijven leeg | Klein | Opvangen in `Icon.tsx`. Laat de test daarna 2 seconden langer open, dan is hij niet meer wisselvallig |
| 7 | Is de database onbereikbaar bij het opstarten, dan duurt het laadscherm ongeveer 9 seconden op web. Er komt geen uitleg | Klein | Een kortere wachttijd voor de naam, want die staat ook in de sessie |
| 8 | N3: het manifest vraagt opslagtoestemmingen en `SYSTEM_ALERT_WINDOW` | Klein | **Aanvaard door Loïc op 23 december 2026.** Voorstel was: Loïc beslist, liefst vóór de build, want `app.json` wijzigen vraagt een nieuwe build |
| 9 | Uitloggen op één toestel beëindigt ook de sessies op je andere toestellen. Dat bleek bij het testen | Klein | Beslis of dat zo mag. Anders alleen lokaal uitloggen |
| 10 | T2: 3 typefouten in `fonts.cy.ts` | Klein | Meenemen in Story_011 |
| 11 | `story-execution-tracker.md` zegt nog dat migratie 003 niet uitgevoerd is. De tests bewijzen van wel | Klein | Bijwerken door `adf-development` |

### Niet getest

- **Er is geen EAS-build gemaakt en niets op een gsm getest.** Deze controle bewijst niet dat de app op een echt toestel werkt. Het samenvoegen van het manifest door Gradle is ook niet uitgevoerd. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`), en Loïc meldde de gsm-tests als ok.
- De waarden van de Supabase-variabelen op EAS. Zijn die fout, dan start de app niet goed.
- Echte lettertypes en iconen op Android, de camera, het scannen, vliegtuigmodus en TalkBack.

**Aannames:** de twee nieuwe testbestanden wijzigen tijdelijk gegevens van test1 en test2 in de echte database. Achteraf gecontroleerd: de namen en het lidmaatschap zijn zoals voordien, en er bleven geen ratings of foto's achter.

**Advies:** een development build haalt de code van je computer, dus die kan nu al. Los punt 1 en 2 op voor je een preview-build maakt, want daar zit de code vast in. Beslis over punt 5 en 8 voor je eender welke build start.

**Eindzin van toen:** klaar om te builden. De huidige eindzin staat onderaan bij de hercontrole van punt 12.

## Hercontrole van punt 1, punt 2, N12 en N13

- **Datum:** 23 december 2026, code van commit `fc74bdb`, op een verse webbuild
- **Kort:** punt 1, punt 2 en N12 zijn opgelost op web. N13 is opgelost in de code, maar alleen een gsm kan het bewijzen. Geen blokkerende of belangrijke nieuwe punten, wel twee kleine.

| Punt | Oordeel | Bewijs |
| --- | --- | --- |
| Punt 1 groepen laden | **Opgelost op web**, op één zeldzaam geval na (punt 12) | Nagebootst: traag laden, geen internet, en serverfouten 400, 401, 500 en 503. "Geen groep" verscheen nooit. Eerst "Je groepen laden…", dan de fout met "Opnieuw proberen". Met internet komen de groepen vanzelf |
| Punt 2 lettertypes | **Opgelost op web**, op Android nog te testen. Ok, gemeld door Loïc op 29 december 2026 (test 47) | Mislukt: meteen een melding in de console. Te traag: een melding na 5 seconden. Lukt het, dan geen melding. In een webbuild die net als Android op de lettertypes wacht, start de app nog altijd: meteen na een fout, en na 5 seconden als het traag gaat |
| N12 groepen tijdens het posten | **Opgelost op web** | Klik, spatie en Enter doen niets tijdens het posten. De verstuurde groepen zijn die van het scherm. Mislukt het posten, dan werkt de keuze weer en is ze bewaard |
| N13 eerste tik | **Opgelost in de code, nog te testen op toestel**. Ok, gemeld door Loïc op 29 december 2026 (test 43) | `Screen` geeft `handled` door. In de broncode van React Native 0.76.9 gaat de tik dan naar de knop, en sluit een tik ernaast het toetsenbord |

### Wat apart is nagekeken

- **De aangepaste test in `offline.cy.ts` is niet verzwakt.** De oude eiste de foute tekst "Je zit nog in geen groep". De nieuwe eist "Je groepen laden…" en dat de foute tekst er niet staat. De rest is gelijk. Hij faalt op het oude gedrag.
- **De lettertypetests negeerden te veel.** Ze lieten elke onafgehandelde fout door, niet alleen T3. In de praktijk kwam er telkens precies één, die van T3. De tests laten nu alleen de twee bekende meldingen van T3 door.
- **De blokkering botst niet met de stories.** Story_007 AC4 en AC5 blijven gelden: er komt een duidelijke fout, alles blijft staan en opnieuw posten lukt. BR-23 gaat over de balk, niet over posten. Wie in geen groep zit of alle groepen uitvinkt, kan gewoon posten, en er wordt niets gedeeld. Alleen wie de groepen niet geladen krijgt, kan ook niet voor zichzelf posten.
- **Geen nieuwe fout in de andere schermen.** De vijf tabs geven geen fout in de console. Op web werkt de eerste klik, en een klik ernaast haalt de focus uit het veld. Het filter op Home gebruikt dezelfde keuzeknop en werkt nog. Een ander account ziet geen oude groepen.

### Testresultaten

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `node --test`, alle bestanden in `tests/` | 46 van 46 |
| Cypress, alle 14 bestanden samen | **85 van 85**, ook met de echte database |
| Tegenproef: `fonts`, `offline` en `location` op een build met het oude gedrag teruggezet | 6 tests falen, zoals verwacht: 2 voor punt 2, 3 voor punt 1 en 1 voor N12 |
| Tijdelijke tests, niet in de repo | 11 voor punt 1, N12 en de schermen, 8 voor de lettertypes. Alle geslaagd |
| `npx expo export` voor web en Android | Geslaagd |

- **Nieuw:** 1 test in `offline.cy.ts`: wie in geen groep zit, kan posten.
- **T3 bestaat nog.** De oude lettertypetest slaagde deze keer, maar kan nog wisselvallig zijn.

### Nieuwe punten

| # | Punt | Ernst | Voorstel |
| --- | --- | --- | --- |
| 12 | **"Geen groep" kan nog verouderd zijn.** Open je Toevoegen zonder groep, word je daarna lid, en mislukt het laden dan, dan staat er nog "Je zit nog in geen groep". Post je dan, dan wordt de rating met niemand gedeeld. Nagebootst. Hetzelfde kan tijdens het herladen, en een nieuwe groep naast je oude ontbreekt dan zonder melding (dat laatste alleen gelezen in de code) | Klein, want zeldzaam, maar niet te herstellen | Behandel een lege lijst na een mislukte of lopende lading als "niet geladen". Liefst vóór de preview-build |
| 13 | De melding "Je groepen zijn nog niet geladen" blijft staan als de groepen er intussen wel zijn. Opnieuw posten werkt en haalt ze weg | Klein | De melding wissen zodra de groepen geladen zijn |

Van de vorige lijst zijn punt 1, 2 en 4 afgehandeld. Punt 3 en 5 tot 11 blijven open. De vier oplossingen zelf hebben nog geen code review.

### Zelf te testen op toestel

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 43 | Typ "Duvel" op Toevoegen en tik één keer op het resultaat. Doe hetzelfde met "Inloggen", "Join" en "Opslaan" op Profiel | De eerste tik werkt meteen (N13) | ok, gemeld door Loïc op 29 december 2026 |
| 44 | Tik met het toetsenbord open naast een veld, en scroll. Log ook in met een fout wachtwoord | Een tik ernaast sluit het toetsenbord. De foutmelding is zichtbaar of je kan ernaartoe scrollen | ok, gemeld door Loïc op 29 december 2026 |
| 45 | Post een rating met foto en tik tijdens het posten op een groep | De groepen zijn gedimd en veranderen niet (N12) | ok, gemeld door Loïc op 29 december 2026 |
| 46 | **Preview-build.** Open de app met internet, ga in vliegtuigmodus en open pas dan Toevoegen. Zet internet weer aan | Laden, na enkele seconden een fout met "Opnieuw proberen", en daarna vanzelf je groepen (punt 1) | ok, gemeld door Loïc op 29 december 2026 |
| 47 | Bekijk bij het opstarten de console van een development build | Geen melding "De lettertypes", en de iconen zijn zichtbaar (punt 2) | ok, gemeld door Loïc op 29 december 2026 |

Test 1 tot 20 en 29 tot 42 staan ook nog open. **Bijgewerkt op 29 december 2026:** Loïc meldde ze allemaal als ok.

### Niet getest

- Niets op een gsm, en geen EAS-build. Het toetsenbord en de lettertypes op Android zijn dus niet bewezen. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`), en Loïc meldde test 43 tot 47 als ok.
- Een echte fout van de server. Die is nagebootst.

**Aannames:** het oude gedrag voor de tegenproef is teruggezet in een kopie van de webbuild, niet door de oude commit te bouwen. De blokkering bij het posten blijft een keuze voor Loïc. Achteraf gecontroleerd: de namen en het lidmaatschap van de testaccounts zijn zoals voordien, en er bleven geen ratings of foto's achter.

### Eindzin van toen

De huidige eindzin staat onderaan bij de hercontrole van punt 12.

- **Development build: klaar om te builden.** Hij is ook nodig, want de huidige mist `expo-file-system`. De code komt van je computer, dus latere oplossingen in de code vragen geen nieuwe build. Beslis wel eerst over punt 5 en 8, want die zijn native.
- **Preview-build: klaar om te builden.** Punt 1 en 2 hielden hem tegen en zijn opgelost. Beslis ook hier eerst over punt 8. Advies: test eerst 43 tot 45 en 47 met de development build en los punt 12 op, want in een preview-build zit de code vast.

## Hercontrole van punt 12

- **Datum:** 23 december 2026, code van commit `f390c78`, op een verse webbuild
- **Kort:** punt 12 is opgelost op web, ook met de echte database. Punt 13 komt nu iets vaker voor en blijft klein. Eén nieuw klein punt (14).

| Vraag | Oordeel | Bewijs |
| --- | --- | --- |
| Zonder groep, lid worden, herladen mislukt | **Opgelost op web** | De fout met "Opnieuw proberen" komt in de plaats van "geen groep", en posten is geblokkeerd. Na "Opnieuw proberen" is er precies 1 rating, gedeeld met de groep. Zo ook met test2 in de echte Supabase. Alleen de serverfout was nagebootst |
| Verbinding terug | Geslaagd | De groepen komen vanzelf en de review staat er nog |
| Laat antwoord van een vorige poging | Geslaagd | Alle 9 combinaties van fout, geen groep en groepen, telkens met het oude antwoord eerst en laatst. Ook 9 pogingen door elkaar. Het scherm eindigt altijd op het antwoord van de laatste poging |
| Nooit hangen op "Je groepen laden…" | Geslaagd, **behalve als de laatste aanvraag nooit antwoord krijgt** | Zie punt 14 |
| Echt in geen groep | Geslaagd | Posten lukt, ook na het wisselen van tab en als de verbinding terugkomt tijdens het posten. Telkens 1 rating, met niemand gedeeld |
| Al groepen, herladen mislukt (AC4) | Geslaagd | Na meerdere mislukte pogingen staan bier, score, review, foto, groepen en keuze er nog. De rating gaat alleen naar de aangevinkte groep |

### Testresultaten van punt 12

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `node --test`, alle bestanden in `tests/` | 46 van 46 |
| Cypress, alle 14 bestanden samen, één keer | **89 geslaagd, 2 gefaald** van 91. Beide fouten zaten in de test, niet in de app |
| Daarna, met de verbeterde tests: `location`, `login`, `offline-database` en `offline` samen, 3 keer | Elke keer 32 van 32. De hele suite is niet nog eens gedraaid |
| Tegenproef: `offline` op een build met het oude gedrag teruggezet | 4 tests falen, zoals verwacht |
| Tegenproef: `offline` op een build waarin alleen late antwoorden weer meetellen | 2 tests falen, zoals verwacht |
| Tijdelijke tests, niet in de repo | 16 met een nagebootste database en 1 met de echte. Alle geslaagd |

- **Waarom 2 tests faalden:** de test stelde het tweede antwoord soms al in voor de eerste aanvraag aankwam. De schermafdruk toont dat beide aanvragen het tweede antwoord kregen. De tests wachten nu tot de eerste aanvraag ontvangen is.
- **De test van de ontwikkelaar voor een laat antwoord is strenger gemaakt.** Chrome hield de tweede aanvraag tegen tot de eerste klaar was. Een antwoord dat na dat van de laatste poging komt, werd dus niet getest. Nu wel. De verwachtingen van de test zijn gelijk gebleven.
- **Nieuw:** 3 tests in `offline.cy.ts`: een late fout of een laat "geen groep" bij iemand met groepen, vanzelf herstellen met internet, en posten zonder groep na het wisselen van tab.

### Punten na punt 12

| # | Punt | Ernst | Voorstel |
| --- | --- | --- | --- |
| 13 | **De blijvende melding komt nu iets vaker voor.** Dat klopt met het vermoeden van de ontwikkelaar. Wie in geen groep zit en post tijdens het herladen, krijgt nu de melding. Op het oude gedrag werd die rating meteen gepost. De melding blijft staan, ook naast "Je zit nog in geen groep". Meestal duurt het laden kort, dus het is zeldzaam. Er gaat niets verloren: opnieuw posten geeft precies 1 rating | Blijft klein | De melding wissen zodra de groepen geladen zijn |
| 14 | **Krijgt de laatste aanvraag nooit antwoord, dan blijft "Je groepen laden…" staan, zonder "Opnieuw proberen".** Posten kan dan niet. Nagebootst: na 15 seconden stond het er nog. React Native stelt op Android standaard geen tijdslimiet in (gelezen in de code). Van tab wisselen start een nieuwe poging, en het formulier blijft. Dit bestond al bij een eerste bezoek, maar treft nu ook wie in geen groep zit | Klein | Na bijvoorbeeld 15 seconden de fout met "Opnieuw proberen" tonen |

- **Punt 12 is afgehandeld.** Eén deel blijft bewust zo: heb je al groepen en mislukt het herladen, dan ontbreekt een nieuwe groep zonder melding (AC4).
- Punt 3, 5 tot 11, 13 en 14 blijven open. De oplossing van punt 12 heeft nog geen code review.

### Zelf te testen op toestel (punt 12)

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 48 | **Preview-build, account zonder groep.** Open Toevoegen, vul bier en score in en ga naar Groepen. Join een groep, zet vliegtuigmodus aan en open Toevoegen. Zet internet weer aan en post | Eerst laden, dan een fout met "Opnieuw proberen", nooit "geen groep". Daarna komt de groep vanzelf, het formulier staat er nog en de rating is gedeeld | ok, gemeld door Loïc op 29 december 2026 |
| 49 | **Account zonder groep.** Vul Toevoegen in, wissel enkele keren van tab en post | Even laden, dan "geen groep", en de rating wordt gepost | ok, gemeld door Loïc op 29 december 2026 |

Test 1 tot 20 en 29 tot 47 staan ook nog open. Test 46 verandert niet. **Bijgewerkt op 29 december 2026:** Loïc meldde ze allemaal als ok.

### Niet getest bij punt 12

- Niets op een gsm, en geen EAS-build. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`), en Loïc meldde test 48 en 49 als ok.
- Een echte serverfout, en een echt netwerk dat nooit antwoordt. Die zijn nagebootst.

**Aannames:** het oude gedrag is teruggezet in een kopie van de webbuild, niet door de oude commit te bouwen. Achteraf gecontroleerd in de database: de namen, het lidmaatschap en het aantal ratings van test1 zijn zoals voordien. De testrating van test2 is verwijderd en er bleven geen foto's achter.

### Eindzin van toen

De huidige eindzin staat onderaan bij de volledige test van de app.

- **Development build: klaar om te builden.** Hij blijft nodig, want de huidige mist `expo-file-system`. De oplossing van punt 12 is geen native wijziging. Beslis wel eerst over punt 5 en 8, want die zijn native.
- **Preview-build: klaar om te builden.** Punt 12 is opgelost, en punt 13 en 14 houden hem niet tegen. Beslis eerst over punt 8. Advies: test eerst 43 tot 45, 47 en 49 met de development build. Wil je punt 13 en 14 mee, los ze dan voor de build op, want in een preview-build zit de code vast.

## Hertest van Story_007 en Story_008 (taak 6a en 6b)

- **Datum:** 23 december 2026, code van commit `10bc9ee`, op een verse webbuild
- **Stand:** de resultaten per criterium in de tabellen hierboven blijven gelden. Alle tests van beide stories zijn opnieuw uitgevoerd en geslaagd, ook met de echte database. S7 AC7 blijft "deels": er draaide geen schermlezer. Op toestel nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel" bij beide stories.
- **Nieuw:** een test die post terwijl de groepen laden (review N23). Er wordt niets bewaard en het formulier blijft.
- **N22 bestaat nog.** Nagebootst: geeft de database na een verlopen sessie een lege lijst, dan staat er "geen groep" en wordt de rating met niemand gedeeld.

## Story_009: Je account en foto's verwijderen (taak 6c)

- **Datum:** 23 december 2026, code van commit `10bc9ee`
- **Stand:** automatisch geslaagd met een nagebootste Supabase en een lokale Postgres. Sinds taak 8 is ook een leeg wegwerpaccount echt verwijderd via de app, zie onderaan. Een account met foto's, ratings en groepen is nog niet getest in de echte Supabase. **Bijgewerkt op 29 december 2026:** dat is gebeurd met test 51 tot 54, gemeld door Loïc als ok. Die tests dekken op een gsm ook AC1, AC2 en AC3.
- **`004_delete_account.sql` staat al in Supabase.** De functie bestaat en weigert een aanroep zonder login. Of de inhoud gelijk is aan het bestand, is niet nagekeken. De tracker zegt nog dat 004 niet uitgevoerd is.

| Criterium | Automatisch | Echte Supabase | Bewijs |
| --- | --- | --- | --- |
| AC1 uitleg, en VERWIJDER typen | Geslaagd | Niet van toepassing | `account.cy.ts`. Zie N28 |
| AC2 annuleren of iets anders typen | Geslaagd | Niet van toepassing | `account.cy.ts`: geen enkele aanvraag |
| AC3 loginscherm, sessie gewist | Geslaagd | **Geslaagd (taak 8)** | `account.cy.ts`, `account.test.mjs`, `register-database.cy.ts`: opnieuw inloggen lukt niet meer |
| AC4 alles weg, ook meer dan 100 foto's | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 53, 54): de rating is weg, de fotomap is leeg. Alleen automatisch getest: meer dan 100 foto's | 250 nagebootste foto's in `account.test.mjs`, de rijen in Postgres |
| AC5 de groep blijft, oudste lid wordt maker | Geslaagd, **behalve N26** | Deels ok, gemeld door Loïc op 29 december 2026 (test 53, 54): de groep en de leden blijven, het langste lid is maker. Alleen automatisch getest: dat de ratings van de andere leden blijven, want dat staat niet in het verwachte resultaat | Postgres. N26 is niet opnieuw nagebootst, maar de SQL is niet gewijzigd |
| AC6 groep zonder andere leden is weg | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 54) | Postgres |
| AC7 fout bij de foto's | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 52). De fout kwam door vliegtuigmodus | `account.cy.ts`, `account.test.mjs` |
| AC8 fout bij het account | Geslaagd | Alleen automatisch getest: een fout na het wissen van de foto's is op een gsm niet gericht na te doen | Idem |
| AC9 niet zonder login, niet voor een ander | Geslaagd | **Zonder login: geslaagd.** Alleen automatisch getest, in een lokale Postgres: niet voor een ander account | `account-database.cy.ts` (nieuw), Postgres |
| AC10 bieren en cafés blijven | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 53) | Postgres, nu ook voor cafés |

De Postgres-test (15 van 15) voerde migraties 001 tot 004 uit met nagebootste `auth` en `storage`. Hij staat niet in de repo.

## Story_010: De privacyverklaring lezen zonder account (taak 6c)

- **Datum:** 23 december 2026, code van commit `10bc9ee`
- **Stand:** automatisch geslaagd op web. Op toestel nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 vanaf registreren en terug | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 50) | `account.cy.ts`. De ingevulde velden zijn daarna leeg (N31, bevestigd) |
| AC2 vanaf Profiel en terug | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 50) | `account.cy.ts`. Zie punt 18 voor een rechtstreekse link |
| AC3, AC4 inhoud | Geslaagd | Niet van toepassing | `account.cy.ts` |
| AC5 klopt met de code | Geslaagd | Niet van toepassing | Tekst gelezen naast de services en de migraties. Zie N30 voor wat ontbreekt |
| AC6 Frankfurt en contactadres | Geslaagd | Niet van toepassing | Beide staan erin |

## Volledige test van de app

- **Datum:** 23 december 2026, code van commit `10bc9ee`
- **Kort:** alle bestaande functies werken op web. Er zijn vier nieuwe fouten gevonden, waarvan twee belangrijk. Geen enkele blokkeert de app.

| Controle | Resultaat |
| --- | --- |
| Cypress, de 16 bestanden van vóór de volledige test | 102 van 102 |
| Cypress, alle 18 bestanden samen, 3 keer | 121, 122 en 122 van 122. De ene fout is punt 18 |
| Daarna `account.cy.ts`, met de test die nu wacht op de login | 5 keer 9 van 9. De hele suite is niet nog eens gedraaid |
| `node --test`, alle bestanden in `tests/` | 57 van 57 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten. In `cypress/` alleen de 3 van T2 |
| `npx expo export` voor web en Android, `npx expo install --check` | Geslaagd |
| Storybook bouwen | Geslaagd. De stories zelf zijn niet bekeken |
| Schermafdrukken van 8 schermen op 360 breed, lange namen en vreemde tekens | In orde |

**Nieuw in de repo:**

- `regression.cy.ts` (17 tests): registreren, nieuw bier en café, dubbel tikken, zoeken en sorteren, de berekeningen en filter op Home, groepen maken, en foutschermen. Hier was nog geen test voor.
- `access-database.cy.ts` (3 tests, echte database): zonder login is geen tabel te lezen. Een buitenstaander ziet een groep niet, en kan er niet in schrijven of posten als een ander.
- `account-database.cy.ts` (1 test) en 1 test in `offline.cy.ts`.

### Nieuwe punten

| # | Punt | Ernst | Voorstel |
| --- | --- | --- | --- |
| 15 | **Een bestaand bier met een komma, haakje of ander leesteken in de naam is niet te raten.** Zoek "Duvel 6,66": niets gevonden. Voeg het toe en post: "Bier toevoegen mislukt. Controleer je internetverbinding". Zoeken op alleen "Duvel" werkt wel. De app vervangt die tekens door een spatie. Een café gebruikt dezelfde code, maar is niet getest. Nagebootst, en het zoeken bevestigd in Postgres | Belangrijk | Zoek het bestaande bier op de echte naam (`cleanSearchTerm` in `rowParsers.ts`, `createBeer` en `createCafe` in `ratingService.ts`) |
| 16 | **Een ingevuld nieuw café gaat stil verloren.** Vul naam en stad in, vergeet "Gebruik dit café" en post. De rating wordt zonder café bewaard, je ziet "Rating opgeslagen!" en het formulier is leeg. Achteraf is dat niet te herstellen | Belangrijk | Niet posten zolang het caféformulier openstaat, met een melding (`handleSave` in `toevoegen.tsx`) |
| 17 | Een oude fout in het formulier voor een nieuw bier blijft staan na "Sluiten". Voor een nieuw café gelezen in de code, niet getest | Klein | Ook die fouten wissen in `resetForm` |
| 18 | Alleen web: open `/privacy` rechtstreeks terwijl je ingelogd bent en tik meteen op terug. Je komt op Home in plaats van Profiel, want de app weet nog niet dat je ingelogd bent | Klein | Aanvaarden, of wachten op `isInitialized` |
| 19 | Een onbekende URL op web toont een Engelse pagina van Expo ("Unmatched Route") | Klein | Een eigen `app/+not-found.tsx` in het Nederlands |
| 20 | Joinen zonder netwerk geeft pas na ongeveer 12 seconden een fout | Klein | Zelfde oorzaak als punt 7 |
| 21 | "8 bieren" telt ratings: 8 keer hetzelfde bier geeft ook 8 | Klein | Loïc beslist of dat zo bedoeld is |

**Bevestigd en nog open:** N22, N28 (een spatie na VERWIJDER houdt de knop uit) en N31.

**Voor taak 6d (Story_011):**

- `/details/1` toont nog voorbeeldtekst.
- Geen `accessibilityLabel` op de link "Mijn top", de sorteerknoppen, en elke klikbare kaart (hotspot, groepen, bieren). De sorteerknoppen, bierkaarten en groepskaarten staan niet met naam in AC3 van die story.

**Let op bij N26:** 004 is al uitgevoerd. De oplossing vraagt dus een nieuwe migratie `005`, geen aanpassing van 004.

### Zelf te testen op toestel (taak 6a, 6b en 6c)

Gebruik voor test 50 tot 54 **een nieuw wegwerpaccount W**, nooit je eigen, demo- of testaccounts. A en B zijn gewone leden, die verwijder je niet. Noteer eerst het id van W in Supabase.

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 50 | Open de privacyverklaring vanaf registreren en vanaf Profiel. Ga terug met de pijl en met de Android-terugknop | Terug op registreren, en terug op Profiel (S10 AC1, AC2) | ok, gemeld door Loïc op 29 december 2026 |
| 51 | W maakt groep "Samen" (A joint, daarna B) en groep "Alleen". W post in "Samen" een rating met foto, locatie, nieuw bier en nieuw café. A post er ook een. Typ daarna als W `verwijder`, dan VERWIJDER, en annuleer | De knop werkt alleen bij VERWIJDER, en er is niets weg (S9 AC1, AC2) | ok, gemeld door Loïc op 29 december 2026 |
| 52 | Bevestig als W in vliegtuigmodus, en daarna met internet | Eerst een fout en het account bestaat nog, daarna het loginscherm (S9 AC3, AC7) | ok, gemeld door Loïc op 29 december 2026 |
| 53 | Herstart de app en log in als W. Bekijk "Samen" als A en zoek het bier en het café van W | Inloggen lukt niet. "Samen" bestaat nog met A en B, zonder de rating van W. Bier en café bestaan nog (S9 AC3, AC4, AC5, AC10) | ok, gemeld door Loïc op 29 december 2026 |
| 54 | Kijk in Supabase bij Authentication, `groups` en Storage, map `photos/<id van W>` | W is weg, A is maker van "Samen", "Alleen" is weg, de map is leeg (S9 AC4, AC5, AC6) | ok, gemeld door Loïc op 29 december 2026 |
| 55 | Kies VERWIJDER uit de suggesties van je toetsenbord | De knop werkt (N28). Bevestig niet met een echt account | ok, gemeld door Loïc op 29 december 2026 |

Voor 6a en 6b gelden test 38 tot 42, 46, 48 en 49. Ook 1 tot 20, 29 tot 37, 43 tot 45 en 47 staan nog open. **Bijgewerkt op 29 december 2026:** Loïc meldde ze allemaal als ok.

### Niet getest

- Niets op een gsm en geen EAS-build: camera, scannen, toetsenbord, echte lettertypes, vliegtuigmodus en TalkBack. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`), en Loïc meldde de gsm-tests als ok.
- Echt registreren en een echt account verwijderen, want dat maakt of wist accounts in je database.
- De live PWA op Vercel, en andere browsers dan die van Cypress.

**Aannames:** de tests gebruikten alleen test1, test2 en Testgroep in de echte database. Achteraf gecontroleerd: de namen zijn geen testnamen meer, test2 is geen lid van Testgroep, en er bleven geen testratings of testfoto's achter.

### Eindzin

- **Development build: klaar om te builden.** Beslis eerst over punt 5 en 8, want die zijn native.
- **Preview-build: los eerst punt 15, 16 en N22 op.** Ze houden de build technisch niet tegen, maar er kan een rating fout of niet bewaard worden, en in een preview-build zit de code vast.

## Story_011: Code opruimen volgens de schoolregels (taak 6d)

- **Datum:** 23 december 2026, code van commit `0450df8`
- **Stand:** alle criteria automatisch geslaagd op web. TalkBack op toestel is nog niet getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".
- **Let op:** voor deze story staat er nog geen review in `code-review.md`.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 `/details/<id>` naar Home of login | Geslaagd | Niet van toepassing | `cleanup.cy.ts`, en apart op de productiebuild. De map `details` bestaat nog |
| AC2 `Row`, `Stack` en `Menu` | Geslaagd | Niet van toepassing | Geen enkele `as` of `null` meer in die bestanden. `primitives.test.mjs` |
| AC3 labels en rollen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 56, 57, 58, 62, 67): kaarten, "Mijn top", sorteerknoppen, het selectievakje en de keuzes in Instellingen. Alleen automatisch getest: `Menu`, want dat staat op geen enkel scherm | `primitives.test.mjs`, `cleanup.cy.ts`. Zelf nagekeken met de TypeScript-parser: elke `Pressable` en klikbare `Card` in `app/` en `src/` heeft een label en rol, ook de sorteerknoppen en bierkaarten |
| AC4 zoektocht naar typen en `console.log` | Geslaagd | Niet van toepassing | Zelf herhaald. Er blijven 9 keer `null` en 2 keer `console.error` over, allemaal met reden in de lijst van `development-summary.md` |
| AC5 API-calls buiten `src/services` | Geslaagd | Niet van toepassing | Zelf herhaald: geen |
| AC6 zelfde uiterlijk | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 59): Home, Ratings, Toevoegen, Groepen, een groep en Profiel. Alleen automatisch getest: login en registreren | Zie hieronder |

**AC6 in detail:** de webbuild van vóór en na de story vergeleken op 25 schermbeelden (13 op 360 breed, 12 op 1024 breed). Tekst, plaats en stijl van elk element zijn gelijk. De foto's zijn per pixel gelijk, op 8 pixels na aan de rand van één blokje in de QR-code, op 1024 breed. Dat is een afronding van de browser, want het getekende pad is gelijk. Deze vergelijking was tijdelijk en staat niet in de repo.

### Testscenario's

| Scenario | Resultaat |
| --- | --- |
| `/details/1`, ingelogd en uitgelogd | Geslaagd |
| TalkBack op Home, Groepen en Toevoegen | Ok, gemeld door Loïc op 29 december 2026 (test 56 tot 58) |
| Alle maten van `gap` en `padding` | Geslaagd |
| `Menu` open en dicht in Storybook | Geslaagd in de gebouwde Storybook. Het sluiten zelf is getest in `primitives.test.mjs`, want de story doet niets bij een tik |
| Alle bestaande Cypress-tests | **124 van 125.** De ene fout is T3, zie hieronder |

### Controles (DoD)

| Controle | Resultaat |
| --- | --- |
| Cypress, alle 19 bestanden, ook met de echte database | 124 van 125, 1 keer gedraaid |
| `fonts.cy.ts` apart, 6 keer | 3 keer 5 van 5, **3 keer 4 van 5** (T3) |
| `node --test tests/*.test.mjs` | 71 van 71 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx tsc --noEmit -p cypress/tsconfig.json` | **Nog altijd de 3 fouten van T2** |
| `npx expo export` voor web en Android | Geslaagd |
| `npx storybook build` | Bouwt, maar **12 van de 54 stories crashen** (punt 22) |
| `npx storybook dev` | **Gefaald** op deze Windows-computer (punt 23) |

### Bevindingen

Geen enkele bevinding komt door de code van Story_011.

| # | Punt | Ernst | Voorstel |
| --- | --- | --- | --- |
| 22 | In de gebouwde Storybook tonen alle stories van `Icon`, `InputField`, `Nav` en `NavItem` een fout: `__DEV__ is not defined`. De vorige test keek alleen of het bouwen lukte | Middel | `define: { __DEV__: false }` (of `true` in ontwikkelmodus) in `viteFinal` van `.storybook/main.ts` |
| 23 | `npm run storybook` stopt met bouwfouten. Zeker een deel van de oorzaak: `REACT_NATIVE_PACKAGE_REGEX` in `.storybook/main.ts` verwacht `/`, maar Windows geeft paden met `\`. Daarnaast wordt een bestand van `react-native-safe-area-context` niet gevonden | Middel | De regex ook `\` laten aanvaarden, en daarna de tweede fout bekijken |
| T3 | De test "toont de app ook als geen enkel lettertype laadt" faalt vaker dan gedacht: 4 van de 7 keer. Het icoon laadt zijn lettertype zelf opnieuw en vangt de fout niet op. Bestond al voor deze story | Laag | Die ene fout negeren in de test, zoals de twee tests eronder al doen |
| T2 | De 3 typefouten in `fonts.cy.ts` zouden meegaan in Story_011, maar staan er nog | Laag | Meenemen met T3 |

Punt 15, 16 en N22 van de volledige test staan nog open. Ze horen niet bij deze story.

### Zelf te testen op toestel (taak 6d)

Zet TalkBack aan bij Instellingen, Toegankelijkheid. Veeg naar rechts voor het volgende element, dubbeltik om te openen.

| # | Test | Verwacht | Resultaat |
| --- | --- | --- | --- |
| 56 | Veeg op Home over "Mijn top" en de hotspot, en open de hotspot | "Mijn top, link". De hotspot leest café, score, aantal ratings en groep voor, en opent de groep (AC3) | ok, gemeld door Loïc op 29 december 2026. De hotspot opent nu het café, zie test 97 in `gsm-tests.md` |
| 57 | Veeg op Groepen over een groep, en op Ratings over de sorteerknoppen | Naam en aantal leden. Bij de sorteerknoppen hoor je welke actief is (AC3) | ok, gemeld door Loïc op 29 december 2026 |
| 58 | Zoek op Toevoegen een bier, kies het en veeg over de gekozen kaart. Doe hetzelfde met een café | Je hoort de naam en de details, en bij een gekozen kaart ook "Wijzig" (AC3) | ok, gemeld door Loïc op 29 december 2026 |
| 59 | Zet TalkBack uit en loop door Home, Ratings, Toevoegen, Groepen, een groep en Profiel | Ziet er hetzelfde uit als voorheen (AC6) | ok, gemeld door Loïc op 29 december 2026 |

### Niet getest

- Niets op een gsm en geen EAS-build. `Checkbox`, `Radio`, `Menu` en `Tag` staan op geen enkel scherm, dus die zijn ook niet met TalkBack te testen in de app. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`). `Checkbox` en `Radio` staan intussen wel in de app en zijn getest met TalkBack (test 62 en 67).
- De live PWA op Vercel.

Na de tests nagekeken in de echte database: geen testratings meer, test2 is geen lid van Testgroep, en de namen van test1 en test2 zijn geen testnamen.

### Opgelost na de test: T2 en T3

- **T3:** de test negeert nu alleen de bekende fout van het icoonlettertype, zoals de twee tests eronder. Elke andere fout laat hem nog falen. `fonts.cy.ts` slaagde daarna 12 van de 12 keer (5 van 5 tests). De app zelf is niet gewijzigd: het icoon vangt die fout nog altijd niet op.
- **T2:** `npx tsc --noEmit -p cypress/tsconfig.json` geeft de 3 fouten niet meer.
- De volledige Cypress-suite is hierna niet opnieuw gedraaid. Alleen `fonts.cy.ts` is gewijzigd.
- **Nog open voor de developer:** punt 15, 16, 22, 23 en N22.

## Unit tests en extra Cypress-tests (taak 8)

- **Datum:** 23 december 2026, app-code van commit `35b9cbf`. De code van de app is niet gewijzigd.
- **Stand:** alles geslaagd, geen nieuwe fouten in de app gevonden. Eén beperking, bij het nieuwe bier (zie hieronder).

### Unit tests met Vitest 3.2.7 (`npm run test:unit`)

| Bestand in `tests/unit/` | Resultaat | Wat |
| --- | --- | --- |
| `rowParsers.test.ts` | 15 van 15 | Lege en foute waarden, omzetten van rijen, zoekpatronen |
| `groupService.test.ts` | 19 van 19 | `normalizeInviteCode` en de QR-controle |
| `format.test.ts` | 24 van 24 | `formatDate`, `formatTimeAgo`, `formatDayPart` en `formatScore`, met een vaste datum |
| `username.test.ts` | 21 van 21 | Lengte van de gebruikersnaam, bij registreren en bij wijzigen |
| `secureSessionStorage.test.ts` | 16 van 16 | Splitsen, samenvoegen, kortere waarde, ontbrekend stuk, verwijderen |
| **Totaal** | **95 van 95** | |

- `supabaseClient` en `expo-secure-store` zijn nagebootst. Elke echte aanvraag laat een test falen.
- **Vinden de tests echte fouten?** In een kopie van de code zijn 11 fouten gezet, een per keer. De tests vonden ze alle 11.
- `toRating` maakt van een ongeldige score een 1. De test legt dat bestaande gedrag vast. De database weigert zo'n score al.

### Cypress (`npm run cypress:run`, met `npm run web` ernaast)

De volledige suite is 1 keer gedraaid: **137 van 137** in 23 bestanden.

| Bestand | Resultaat | Bestand | Resultaat |
| --- | --- | --- | --- |
| `access-database` | 3 van 3 | `offline-database` | 2 van 2 |
| `account-database` | 1 van 1 | `offline` | 21 van 21 |
| `account` | 9 van 9 | `photo-privacy` | 6 van 6 |
| `cleanup` | 3 van 3 | `photo` | 12 van 12 |
| `create-group` (nieuw) | 1 van 1 | `rate-beer` | 2 van 2 |
| `fonts` | 5 van 5 | `register-database` (nieuw) | 1 van 1 |
| `group-qr` | 3 van 3 | `regression` | 18 van 18 |
| `join-group` | 3 van 3 | `safe-area` | 10 van 10 |
| `location-privacy` | 7 van 7 | `tabs` (nieuw) | 5 van 5 |
| `location` | 9 van 9 | `username-database` (1 test erbij) | 7 van 7 |
| `login` | 3 van 3 | `username` | 5 van 5 |
| `new-beer` (nieuw) | 1 van 1 | | |

De nieuwe tests gebruiken de echte database:

| Gevraagd | Test | Opruimen |
| --- | --- | --- |
| Elke tab laadt | `tabs.cy.ts` | De testrating |
| Groep maken, code en QR-code zien | `create-group.cy.ts`. De code op het scherm is die uit de database. De inhoud van de QR-afbeelding is niet gescand | De groep |
| Rating met een nieuw bier | `new-beer.cy.ts`, met een beperking | De rating |
| Naam wijzigen en terugzetten | `username-database.cy.ts`, allebei via de app | De naam, ook als de test faalt |
| Registreren en verwijderen | `register-database.cy.ts`. Daarna lukt inloggen niet meer | Het account, ook als de test halfweg stopt |

- **Beperking bij het nieuwe bier:** niemand mag een bier verwijderen, dus een echt testbier zou voor altijd in ieders zoeklijst staan. De test beantwoordt daarom zelf het toevoegen van het bier, met het id van Testbier. De rating is wel echt. Dat de echte database een nieuw bier aanvaardt, is dus **niet getest**.
- **E-mailbevestiging staat uit** in Supabase. Staat ze ooit aan, dan faalt de registratietest vooraf met een duidelijke melding, en vertrekt er geen mail.
- **Geen service role key.** Een taak kan alleen een account verwijderen met een adres als `e2e-wegwerp-<nummer>@test.be`.

### Andere controles

| Controle | Resultaat |
| --- | --- |
| `node --test tests/*.test.mjs` (de oudere tests) | 93 van 93 |
| `npx tsc --noEmit` | Alleen de 21 bekende TS2307-fouten |
| `npx tsc --noEmit -p cypress/tsconfig.json` | Geen fouten |

`cypress.env.example.json` is nieuw, met de vier namen `TEST1_EMAIL`, `TEST1_PASSWORD`, `TEST2_EMAIL` en `TEST2_PASSWORD` en lege waarden.

### Niet getest

- Niets op een gsm. De open toesteltests hierboven blijven gelden. **Bijgewerkt op 29 december 2026:** Loïc meldde ze als ok.
- Een echt account verwijderen dat foto's, ratings of groepen heeft (test 51 tot 54). **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.
- Of `005_delete_account_lock.sql` al in Supabase staat.

## Eindrapport

- **Datum:** 24 december 2026, code van commit `3e286b1` (taak 9)
- **Kort:** alle automatische tests slagen. Geen blokkerende punten in de code gevonden. Drie belangrijke punten vragen iets van Loïc, geen van de drie is een codefout. **Op toestel is alleen Story_005 getest**, de andere stories nog niet. **Bijgewerkt op 29 december 2026:** Loïc meldde alle genummerde gsm-tests als ok.

### Punten

E1 tot E11 zijn nieuw in dit rapport, of samengevat uit eerdere open punten. "Gelezen" betekent: gezien in de code, niet uitgeprobeerd.

| # | Punt | Ernst | Bestand | Voorstel |
| --- | --- | --- | --- | --- |
| E1 | **Bijna niets is op een gsm getest.** Alleen test 21 tot 28 (Story_005) zijn gedaan. Camera, QR scannen, ingelogd blijven, notch, toetsenbord, vliegtuigmodus en TalkBack zijn op Android onbewezen. **Bijgewerkt op 29 december 2026:** Loïc meldde alle genummerde gsm-tests als ok | Belangrijk | `gsm-tests.md`, en de toesteltabellen hierboven | Loïc: voer de open toesteltests uit met de build, te beginnen met 1, 4, 5, 13, 30, 31 en 39 |
| E2 | **Onbekend of migratie 005 in Supabase staat.** Zonder 005 kan een groep verdwijnen als de maker en zijn opvolger tegelijk hun account verwijderen (N26). De kans is heel klein. De app werkt ook met alleen 004 | Belangrijk | `supabase/migrations/005_delete_account_lock.sql` | Loïc: voer 005 uit. Het script is herhaalbaar, dus twee keer uitvoeren kan geen kwaad |
| E3 | **Wie het demo-account uit de README gebruikt, kan het definitief verwijderen.** Dat kan sinds Story_009 via Profiel. Een lector die die functie test, sluit daarmee de demo voor iedereen af. Het wachtwoord in de README is een bewuste keuze, dit gevolg is nergens genoteerd. Gelezen, niet uitgeprobeerd | Belangrijk | `README.md`, `app/(app)/profiel.tsx` | Zet in de README dat je daarvoor een nieuw account maakt (`adf-documenter`), en kijk voor het indienen na of de demo-login nog werkt |
| E4 | `npm audit` meldt 57 kwetsbaarheden, waarvan 7 kritiek. De kritieke zitten in ontwikkel- en bouwtools (`storybook`, `vite`, `vitest`, `tinypool`, `tar`, `shell-quote`, `cross-spawn`). In de webbundel van de app is `decode-uri-component` teruggevonden: een kwaadaardige link kan de app laten vastlopen. Er lekken geen gegevens door | Klein | `package-lock.json` | Niet meer wijzigen vlak voor de build. Draai Storybook niet op een openbaar netwerk. Bekijk `npm audit fix` zonder `--force` na het indienen, met alle tests erna |
| E5 | **Een gebruiker mag zijn eigen profielrij rechtstreeks verwijderen.** De app doet dat nergens, maar met een eigen aanvraag aan de API kan het. Zijn groepen verdwijnen dan ook voor de andere leden, tegen BR-33 in, en zijn login blijft bestaan. Gelezen | Klein | `001_init.sql`, `profiles_delete_self` | Aanvaarden, of die policy later weghalen in een nieuwe migratie. `delete_own_account` heeft ze niet nodig |
| E6 | De migratie stelt voor de bucket `photos` geen maximumgrootte en geen bestandstype in. Wie ingelogd is, kan buiten de app om grote of andere bestanden in zijn eigen map zetten. Of er in Supabase zelf een limiet staat, is niet nagekeken | Klein | `001_init.sql`, `storage.buckets` | Loïc: zet in Supabase bij de bucket een limiet, bijvoorbeeld 5 MB en alleen `image/jpeg` |
| E7 | Er is geen eigen limiet op het raden van groepscodes, en een code vervalt niet. Raden is onwaarschijnlijk: er zijn bijna 900 miljoen codes. Gelezen | Klein | `001_init.sql`, `join_group_by_code` | Aanvaarden voor dit schoolproject |
| E8 | **Documenten lopen achter.** `project-context.md` zegt nog dat er geen native code en geen unit tests zijn, en dat elke gebruiker alle foto's kan lezen. `architecture.md` (hoofdstuk 7) en `stories.md` noemen beantwoorde vragen nog open, zoals het contactadres | Klein | `.adf/project-context.md`, `.adf/architecture/architecture.md`, `stories.md` | `adf-context`, `adf-architecture` en `adf-story-writer` |
| E9 | De tracker zegt dat Story_005 nog op toestel te testen is, maar test 21 tot 28 zijn geslaagd. Ook "nog te testen met de echte Supabase" bij Story_008 klopt niet meer | Klein | `story-execution-tracker.md` | `adf-development` werkt de opmerkingen bij |
| E10 | De README beschrijft alleen de PWA: geen foto, locatie, QR-code of account verwijderen, en niets over de Android-build of de tests | Klein | `README.md` | `adf-documenter` |
| E11 | `npx expo-doctor` haalt 17 van 18: de scriptnaam `storybook` is gelijk aan het programma. Bekend en zonder gevolg voor de build | Klein | `package.json` | Aanvaarden |

**Al eerder genoteerd en nog open, allemaal klein:**

- In `code-review.md`: N38 tot N42, de rest van N37, N6, N19, N20, N21 en N30.
- In dit bestand: punt 7, 9, 13, 14 en 17 tot 21.
- Aanvaard door Loïc: N3, N27, N31, en punt 5 en 8 van de Tussencontrole.

### Uitgevoerde controles

| Commando | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | 21 fouten, allemaal de bekende TS2307 in `*.stories.tsx`. Met `-p cypress/tsconfig.json`: geen fouten |
| `npm run test:unit` | 95 van 95 |
| `node --test tests/*.test.mjs` | 97 van 97 |
| `npm run cypress:run`, met `npm run web` ernaast | **139 van 139** in 23 bestanden, 1 keer gedraaid in 8 min 26 s, zonder hapering |
| `npx expo export -p web` | Geslaagd |
| `npx expo-doctor` | **Gefaald op 1 van 18**, zie E11 |
| `npx expo install --check` | Versies in orde |
| `npm audit` | **57 kwetsbaarheden:** 7 kritiek, 20 hoog, 30 matig. Zonder devDependencies 47: 3 kritiek, 18 hoog, 26 matig. `npm audit fix` is niet uitgevoerd |

**Testdata na de suite:** nagekeken met een tijdelijke Cypress-test, die niet in de repo staat. Er waren geen testratings en geen testgroepen meer, test2 is geen lid van Testgroep, en de namen van test1 en test2 zijn die uit `seed.sql`. In de eerste versie van die controle faalden 2 van de 6 tests door een foute verwachting van mij: ik dacht dat de naam in de login gelijk moest zijn aan die in het profiel, maar bij deze accounts is die leeg. Losse foto's zonder rating zijn niet te controleren met de bestaande taken.

### Beveiliging

| Controle | Oordeel | Bewijs |
| --- | --- | --- |
| Geen geheimen in code of git | In orde | Gezocht op sleutels, tokens en `service_role` in de bestanden en de volledige geschiedenis van alle branches. Alleen de bewuste demo-login in de README. Ook de webbundel bevat geen geheime sleutel |
| `.env` en `cypress.env.json` | In orde | Beide genegeerd en in geen enkele commit. Niet geopend |
| RLS op elke tabel | In orde | Staat aan op alle 7 tabellen. `access-database.cy.ts` bewijst dat een bezoeker zonder login niets ziet |
| Migraties 002 tot 005 | In orde, geen te ruime rechten | Gelezen. `delete_own_account` werkt alleen voor `auth.uid()`, heeft een leeg `search_path` en is niet uitvoerbaar zonder login. Zie E5 tot E7 voor 001 |
| Foto's en locatie alleen voor eigenaar en gekozen groepen | In orde | `photo-privacy.cy.ts` en `location-privacy.cy.ts` met de echte database, ook met een vreemd fotopad. Een link werkt tot 1 uur, dat is aanvaard (ADR002) |
| Sessie in SecureStore op native | In orde in de code | `supabaseClient.ts`, en 16 unit tests met een nagebootste opslag. Niet op toestel bewezen. **Bijgewerkt op 29 december 2026:** ingelogd blijven is ok op een gsm (test 1 en 3), een grote sessie is daar niet gericht getest |
| Alleen gebruikte toestemmingen | In orde, op de aanvaarde N3 na | Berekend manifest: camera en locatie. Microfoon en achtergrondlocatie worden verwijderd. Opslag en `SYSTEM_ALERT_WINDOW` zijn aanvaard. Ook `VIBRATE` staat erin, uit de basis van Expo |
| Geen e-mails, tokens of locaties in logs | In orde | Alleen 2 keer `console.error`, over lettertypes (`useAppFonts.ts`) |

### Schoolregels

| Regel | Oordeel |
| --- | --- |
| Mappenstructuur | In orde: vergeleken met `main` zijn er alleen mappen bijgekomen |
| UI uit primitives | In orde, op enkele rechtstreekse `View`- en `Pressable`-bouwstenen in eigen componenten na |
| Geen `null`, `never` of `as` | In orde: geen `as` of `never`. `null` alleen waar Expo, React of Supabase het verplicht, zoals in de lijst van `development-summary.md` |
| API-calls in `src/services` | In orde: geen daarbuiten |
| Kleuren en fonts uit `colors.ts` | In orde: geen kleurcodes daarbuiten |
| Knoppen minstens 48 hoog | In orde op de schermen. Vier ongebruikte basiscomponenten niet (N32) |
| Label en rol op alles wat klikbaar is | In orde: elke `Pressable` en klikbare `Card` nagekeken met de TypeScript-parser |
| Nederlandse teksten | In orde, behalve de standaardpagina van Expo bij een onbekende URL (punt 19) |

### Stories naast de code

Alle 11 stories staan op `Doing`. Dat klopt zolang de toesteltests openstaan. Er ontbreekt geen gebouwd onderdeel. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel" hieronder.

| Story | In de code | Automatisch | Op toestel |
| --- | --- | --- | --- |
| 001 Ingelogd blijven | Aanwezig | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 002 Veilige zones en toetsenbord | Aanwezig | Geslaagd op web | Ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 003 Foto uit de galerij | Aanwezig | Geslaagd, met de echte database | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 004 Foto maken | Aanwezig | Alleen dat de knop op web ontbreekt, en de unit tests | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 005 Locatie | Aanwezig | Geslaagd, met de echte database | **Geslaagd door Loïc** (21 tot 28) |
| 006 QR-code | Aanwezig | QR tonen en tekst controleren geslaagd. Scannen kan niet op web | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 007 Zonder internet | Aanwezig | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 008 Gebruikersnaam | Aanwezig | Geslaagd, met de echte database | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 009 Account verwijderen | Aanwezig | Geslaagd. In de echte database alleen met een leeg account | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 010 Privacyverklaring | Aanwezig, contactadres ingevuld | Geslaagd | Ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |
| 011 Schoolregels | Aanwezig | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026. Per criterium: zie de tabel van de story |

### Niet gecontroleerd

- Alles op een gsm behalve Story_005, een EAS-build en het echte manifest daarvan. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) en Loïc meldde de gsm-tests als ok. Het manifest van die build is niet nagekeken, alleen de toestemmingen in de app-info (test 8).
- Welke migraties en instellingen precies in Supabase staan. De tests bewijzen dat 002, 003 en de functie van 004 werken. Voor 005 bestaat geen test.
- Een account met foto's, ratings en groepen verwijderen in de echte database (test 51 tot 54). **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.
- De live PWA op Vercel, het demo-account en Storybook.

**Conclusie:** er is niets gevonden dat de preview-build technisch tegenhoudt. Dit is geen goedkeuring: E1 en E2 staan nog open, en Loïc beslist.

## Voorlopige eindcontrole

- **Datum:** 24 december 2026, commit `9b3fd19` (controle 1 tot 5 van taak 13)
- **Kort:** alle opnieuw gedraaide commando's gaven het verwachte resultaat. **Nog niet klaar om in te dienen:** de link naar de build ontbreekt, en bijna alle tests op een gsm en taak 11 en 12 moeten nog gebeuren. Dit is geen goedkeuring, Loïc beslist. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) en Loïc meldde de gsm-tests als ok.

| # | Controle | Oordeel | Bewijs |
| --- | --- | --- | --- |
| 1 | `git status` leeg op `opdracht-2-native` | In orde | Leeg bij de start. De branch stond toen 10 commits voor op de laatst bekende stand van GitHub |
| 2 | `.adf`, `.github/agents`, `.claude/agents` en `CLAUDE.md` in git | In orde | Alle vier in git, met 9 rollen in elk van de twee agentmappen |
| 2 | `.env` en `cypress.env.json` niet in git | In orde | Beide genegeerd en in geen enkele commit van alle branches. Niet geopend |
| 3 | Invulvelden in `README.md` | **Door Loïc te controleren** | `[LINK NAAR PREVIEW-BUILD]` staat er nog 2 keer (regel 7 en 38). Dat blokkeert het indienen |
| 3 | Invulvelden in `.adf` | In orde | `documentation.md` verwijst naar het veld hierboven. `[CONTACTADRES]` en `[REGIO SUPABASE]` staan alleen nog in uitleg over velden die al beantwoord zijn |
| 3 | Invulvelden in de privacytekst | In orde | Geen. Contactadres en regio zijn ingevuld |
| 4 | Commando's | In orde | Zie de tabel hieronder |
| 5 | Vereisten | Deels in orde, deels door Loïc te controleren | Zie "Vereisten" |

### Commando's

| Commando | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | Exitcode 2, met 21 fouten: allemaal de bekende TS2307 van `@storybook/react` in `*.stories.tsx` |
| `npm run test:unit` | 95 van 95 |
| `npx expo export -p web` | Geslaagd, naar een tijdelijke map buiten de repo |
| `node --test tests/*.test.mjs` (extra) | 97 van 97 |
| `npm run cypress:run` | **Niet opnieuw gedraaid.** De laatste run blijft 139 van 139 op `3e286b1` |

**Waarom Cypress niet opnieuw:** sinds `3e286b1` zijn alleen documenten en het versienummer in `app.json`, `package.json` en `package-lock.json` gewijzigd. Geen enkel bestand in `app/`, `src/`, `cypress/` of `supabase/` is anders, en de code gebruikt het versienummer niet. De JavaScript-bundel van nu is ook byte voor byte gelijk aan die in `dist` van het Eindrapport.

### Vereisten

De lijst komt uit taak 13. De officiële opgave staat niet in de repo en is dus niet nagelezen.

| Vereiste | Oordeel | Reden |
| --- | --- | --- |
| Lost een echt probleem op | Door Loïc te controleren | Probleem en doelgroep staan in de README. De gebruikerstest (taak 11) en de verwerking (taak 12) zijn nog niet gedaan |
| Werkt op Android | Door Loïc te controleren | Alleen Story_005 is op een gsm getest. Er is nog geen preview-build van deze code. **Bijgewerkt op 29 december 2026:** de preview-build is geslaagd (`bb988d12`, commit `9236a8a`) en Loïc meldde de gsm-tests als ok |
| Werkt als PWA | In orde op de computer, live door Loïc te controleren | De webbuild lukt en de webtests slaagden op `3e286b1`. De live PWA is niet geopend en draait vanaf `main`, zonder de nieuwe functies |
| Werkt volledig | Door Loïc te controleren | Alle 11 stories zijn gebouwd en automatisch getest, met de beperkingen uit het Eindrapport. Ze staan op `Doing` tot de gsm-tests gedaan zijn. **Bijgewerkt op 29 december 2026:** Loïc meldde de gsm-tests als ok |
| E2E getest | In orde op web | 139 van 139 op `3e286b1`. Cypress test de Android-app zelf niet |
| Starter-codebase en richtlijnen gevolgd | In orde | Vergeleken met `main` is geen enkel bestand verwijderd of verplaatst. De schoolregels zijn nagekeken in het Eindrapport, en de code is sindsdien gelijk |
| ADF en agents gecommit | In orde lokaal | Loïc moet de laatste commits nog pushen, anders ziet de lector ze niet |

### README en documentation.md (steekproef)

In orde. Nagekeken: de testaantallen, de stand per story, toestel en Android-versie, de vijf migraties, de scripts, de poort, de testaccounts, de profielen in `eas.json`, de versie en de bekende beperkingen. Er staan geen onbewezen resultaten op een gsm of van een gebruikerstest in.

Niet nagekeken: of het demo-account nog werkt en in een groep met ratings zit.

### Wat nog openstaat voor Loïc

- **Blokkeert het indienen:** de preview-build en de link in de README, de open gsm-tests, en taak 11 en 12. **Bijgewerkt op 29 december 2026:** de build, de link en de gsm-tests zijn in orde.
- Migratie 005 uitvoeren in Supabase, als dat nog niet gebeurd is (E2). Doe dat voor test 51 tot 54.
- De laatste commits pushen, en de live PWA en het demo-account nakijken.

Er is niets nieuws gevonden dat de preview-build technisch tegenhoudt.

## Story_012 en Story_013: akkoord bij het registreren en de privacytekst (deel 1)

- **Datum:** 28 december 2026, code van commit `9c45dfb`. De webexport is gemaakt vlak voor die commit, met dezelfde app-code
- **Stand:** automatisch alles geslaagd, geen nieuwe defecten. Op een gsm nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Commando | Resultaat |
| --- | --- |
| `npm run test:unit` | 111 van 111 |
| `node --test tests/*.test.mjs` | 98 van 98 |
| `npx tsc --noEmit` | Exitcode 2, alleen de 21 bekende TS2307-fouten in `*.stories.tsx` |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| `npm run cypress:run`, volledig, op die export | 152 van 152 in 24 bestanden, ook die met de echte Supabase. Niets herhaald |

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| 012 AC1 vakje uit, niet op inloggen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 60): het vakje staat uit op registreren. Alleen automatisch getest: dat er op inloggen geen vakje staat | `consent.cy.ts` |
| 012 AC2 zonder vinkje | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 60): de melding, en de velden blijven staan. Alleen automatisch getest: dat er niets naar Supabase vertrekt | `consent.cy.ts`: melding, velden blijven, geen enkele aanvraag naar Auth, ook na uitvinken |
| 012 AC3 met vinkje | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 60) | `consent.cy.ts`, en `register-database.cy.ts` met een echt wegwerpaccount |
| 012 AC4 verklaring en terug | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 61) | `consent.cy.ts`: pijl en terugknop van de browser. De terugknop van Android niet |
| 012 AC5 leeg na wisselen of uitloggen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 60): leeg na uitloggen. Alleen automatisch getest: leeg na wisselen naar inloggen | `consent.cy.ts`, `registerForm.test.ts` |
| 012 AC6 link en schermlezer | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 61, 62) | `consent.cy.ts` en `primitives.test.mjs`: naam, rol en stand. Geen echte schermlezer gebruikt |
| 012 BR-43, BR-44 alleen in het geheugen | Geslaagd | Niet van toepassing | `consent.cy.ts`: niets in URL of opslag, leeg na herladen |
| 013 AC1 tekst vergeleken met de code | In orde, gelezen | Niet van toepassing | Tabel in `development-summary.md`, alle onderwerpen staan erin. Steekproef in de code: groepen staan standaard aan, en `sw.js` slaat Supabase over. Elke zin is nagekeken in `code-review.md`, hier niet opnieuw |
| 013 AC2, AC3, AC4 akkoorddatum, Vercel en IP-adres, versiedatum | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 61): de versiedatum (AC4). Alleen automatisch getest: de tekst over de akkoorddatum, Vercel en het IP-adres (AC2, AC3) | `consent.cy.ts` |
| 013 AC5 weergave en taal | Nog niet van toepassing | Nog niet van toepassing | Staan terecht nog niet in de tekst (BR-46). Opnieuw testen na deel 2 en 3 |
| 013 AC6 links en terug | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 50, 61) | `account.cy.ts`, vier tests van Story_010 |

**Risico's:** alleen de app controleert het vinkje, niet de server (N50, aanvaard). OQ-04 blijft open.

**Zelf te testen:** test 60 tot 62 in `gsm-tests.md`. **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.

## Story_014: instellingen en weergave in zwart-wit (deel 2)

- **Datum:** 28 december 2026, nog niet gecommitte code op `f15d51f`, na ronde 1 van de code review (N51 tot N55 opgelost)
- **Stand:** automatisch alles geslaagd, geen nieuwe defecten. Op een gsm nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Commando | Resultaat |
| --- | --- |
| `npm run test:unit` | 133 van 133 |
| `node --test tests/*.test.mjs` | 104 van 104 |
| `npx tsc --noEmit` | Exitcode 2, alleen de bekende TS2307 van `@storybook/react` in `*.stories.tsx`: 25, vier meer door vier nieuwe stories |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| `npm run cypress:run`, volledig, op die export | 180 van 180 in 25 bestanden, ook die met de echte Supabase. Niets herhaald |

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| AC1 tandwiel, terug, geen tab | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 63, 65, 72): het tandwiel, de pijl en de Android-terugknop. Alleen automatisch getest: dat Instellingen geen tab is | `display.cy.ts`: pijl en terugknop van de browser. De terugknop van Android is alleen in de code gelezen |
| AC2 hele app meteen | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 63) | `display.cy.ts`: pagina, tabbalk, themakleur, en ingevulde velden blijven staan. De statusbalk is alleen in de code gelezen |
| AC3 blijft na herstart en uitloggen | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 64) | `display.cy.ts`: herladen, uitloggen en account verwijderen. `displayService.test.ts` ook voor native, met nagebootste opslag |
| AC4 zuiver zwart en wit, rand en focus | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 68, 90): Profiel, Home, Groepen, een groep en het scanscherm. Alleen automatisch getest: de andere schermen, meldingen, laadschermen, lege lijsten, en rand en focus | `display.cy.ts` meet in beide modi elk zichtbaar element, ook fout, laden, leeg, offline en melding. Svg's en het scanscherm vallen buiten die meting. Kleuren: `theme.test.ts`. Randen: `primitives.test.mjs` |
| AC5 zonder kleur te begrijpen | Geslaagd | Alleen automatisch getest: geen gsm-test let op begrijpen zonder kleur | `display.cy.ts`: icoon bij fout en keuze, score in cijfers en woorden |
| AC6 foto's en QR-code | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 63, 68, 90) | `display.cy.ts`: geen filter op foto's, QR-code zwart op wit in beide modi. `theme.test.ts` voor de QR-kleuren in alle drie |
| AC7 grootste letters | **Deels** | Ok, gemeld door Loïc op 29 december 2026 (test 66) | `display.cy.ts` (N51, N52) op gewone grootte. Op 200 % alleen nagebootst en bekeken door de reviewer. Enkel een toestel bewijst dit |
| AC8 naam, rol en 48 bij 48 | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 67): naam, rol en de gekozen optie op Instellingen, met TalkBack. Alleen automatisch getest: de maat van 48 bij 48 | `display.cy.ts` meet Profiel en Instellingen, en `aria-checked` bij de keuze. De grootte op andere schermen is nagekeken door de reviewer. TalkBack niet gebruikt |
| AC9 ongeldige keuze | Geslaagd | Alleen automatisch getest: een ongeldige bewaarde keuze is op een gsm niet na te doen | `display.cy.ts`, `displayService.test.ts`: ook als de opslag weigert |
| AC10 Normaal blijft gelijk | Geslaagd, beperkt | Alleen automatisch getest: geen gsm-test vergelijkt Normaal met de vorige versie | Bestaande tests ongewijzigd geslaagd en kleuren vergeleken in `display.cy.ts`. Het uiterlijk zelf is bekeken door de reviewer, niet door een test |
| Story_013 AC5, deel weergave | Geslaagd | Alleen automatisch getest: de inhoud van de privacytekst | `display.cy.ts`: de weergave staat in de privacytekst. Taal volgt in deel 3 |

**Risico's:** AC7, de statusbalk, het scanscherm in zwart-wit en TalkBack zijn alleen op een gsm te bewijzen. **Bijgewerkt op 29 december 2026:** zie AC2, AC4, AC7 en AC8 in de tabel.

**Zelf te testen:** test 63 tot 68 in `gsm-tests.md`. **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.

## Story_015 en eindtest van Story_012 tot Story_015 (deel 3)

- **Datum:** 28 december 2026, nog niet gecommitte code op `ea60497`, na ronde 1 van de code review (N56 tot N62 opgelost). De code is tijdens de tests niet veranderd
- **Stand:** automatisch alles geslaagd, geen nieuwe defecten. Op een gsm nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Commando | Resultaat |
| --- | --- |
| `npm run test:unit` | 191 van 191 |
| `node --test tests/*.test.mjs` | 104 van 104 |
| `npx tsc --noEmit` | Alleen de 25 bekende TS2307-fouten van `@storybook/react` in `*.stories.tsx` |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| `npm run cypress:run`, volledig, op die export | 222 van 222 in 26 bestanden, ook die met de echte Supabase. Niets herhaald |

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| 015 AC1 taal bij de eerste start | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 69) | `language.cy.ts`, en `languageService.test.ts` voor web en Android met een nagebootst toestel |
| 015 AC2 meteen, velden blijven | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 71, 72, 76) | `language.cy.ts`: login, registreren (ook vinkje en foutmelding), Instellingen en Toevoegen |
| 015 AC3 blijft bewaard | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 70) | `language.cy.ts`: herladen, uitloggen en account verwijderen. `languageService.test.ts`: een andere toesteltaal |
| 015 AC4 geen Nederlands in fr en en | Geslaagd, **niet elk scherm** | Deels ok, gemeld door Loïc op 29 december 2026 (test 73, 74, 76, 91): camera, locatie, scannen, zonder internet, de fotokaarten en de labels van TalkBack. Alleen automatisch getest: de andere schermen en meldingen | `language.cy.ts` op de gewone schermen, lege lijsten, fouten en onbekend adres. `translations.test.ts` zoekt losse zinnen in alle code. Niet op het scherm gezien in fr en en: scannen, en de meldingen over camera en locatie |
| 015 AC5 datums en getallen | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 78) | `language.cy.ts`, `format.test.ts`. Niet bewezen voor Hermes op Android |
| 015 AC6 woord om te wissen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 51, 75): de knop werkt alleen met het woord van de taal. Alleen automatisch getest: dat de privacytekst hetzelfde woord noemt | `language.cy.ts`: per taal weigert de knop de twee andere woorden en kleine letters. De privacytekst noemt hetzelfde woord |
| 015 AC7 ontbrekende sleutel | Geslaagd | Niet van toepassing | `translations.test.ts`. Zelf nagekeken in een kopie: één sleutel weg uit nl, fr of en, en de test faalt telkens |
| 015 AC8 schermlezerlabels | Geslaagd, beperkt | Ok, gemeld door Loïc op 29 december 2026 (test 76) | `language.cy.ts` en `translations.test.ts`. TalkBack niet gebruikt |
| 015 AC9 ongeldige of onleesbare taal | Geslaagd | Alleen automatisch getest: een ongeldige bewaarde taal is op een gsm niet na te doen | `language.cy.ts`, `languageService.test.ts` |
| 015 AC10 bestaande tests in het Nederlands | Geslaagd | Niet van toepassing | `tests/support/dutch.ts`, `cypress/support/e2e.ts`. Geen test verwijderd. Zie de opmerking hieronder |
| 013 AC5 weergave en taal in de privacytekst | Geslaagd | Alleen automatisch getest: de inhoud van de privacytekst | `language.cy.ts` en `display.cy.ts`, en de tekst vergeleken met `languageService.ts` |
| 012, 013 en 014, alle andere criteria | Opnieuw geslaagd | Zie de tabellen bij deel 1 en 2 | Dezelfde tests als hierboven bij deel 1 en 2. 014 AC7 (grote letters) blijft **deels**: enkel een toestel bewijst dit. **Bijgewerkt op 29 december 2026:** ok op een gsm (test 66) |

**Opmerking:** `photo-service.test.mjs` controleert bij een geweigerde camera nu de zin in het vertaalbestand, en niet meer of het scherm die toont. Test 73 op de gsm vangt dat op.

**Risico's:**

- Een build van vóór deel 3 werkt niet met deze code: `expo-localization` is native. Maak eerst een nieuwe build.
- Franse en Engelse teksten zijn nog niet nagelezen door iemand die de taal goed kent.
- Een start zonder flits, de toestemmingsvensters, TalkBack en grote letters in het Frans zijn alleen op een gsm te bewijzen. **Bijgewerkt op 29 december 2026:** Loïc meldde ze als ok (test 69, 70, 73, 76 en 77).
- Nog open: OQ-04, en N50 is aanvaard.

**Zelf te testen:** test 60 tot 78 in `gsm-tests.md`. Tot dan blijven Story_012 tot Story_015 op Doing. **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.

## Story_016 en Story_017: profielfoto en groepsbanner (deel 4)

- **Datum:** 28 december 2026, hertest op commit `d294e5c` van `profielfoto-groepsbanner`. De code is tijdens de tests niet veranderd
- **Stand:** automatisch geslaagd wat zonder migratie 008 te testen is, nu ook op de gewone webexport. **T4 is opgelost.** 3 tests zijn overgeslagen omdat 008 nog niet in Supabase staat. Op een gsm nog niets getest. **Bijgewerkt op 29 december 2026:** zie de kolom "Op toestel".

| Commando, op `d294e5c` | Resultaat |
| --- | --- |
| `npm run test:unit` | 263 van 263 |
| `node --test tests/*.test.mjs` | 112 van 112, met 2 nieuwe tests voor T4 |
| `npx tsc --noEmit` | Alleen de 25 bekende TS2307-fouten van `@storybook/react` in `*.stories.tsx`. Ook voor `cypress/tsconfig.json` geen fouten |
| `npx expo export -p web`, de gewone export | Geslaagd, naar een map buiten de repo |
| `npm run cypress:run`, volledig, op die export | 265 geslaagd, 0 mislukt, **3 overgeslagen**, van 268 in 29 bestanden, ook die met de echte Supabase. Niets herhaald |
| 008 op een lokale wegwerp-Postgres (PGlite), met 001 tot 006 en nagebootste `auth` en `storage` | 26 van 26: de 19 van development en 7 eigen controles. Gedraaid op `33d3f74`, en 008 is sindsdien niet veranderd |

### Defect T4: op de gewone webexport werkte de offline-melding niet (opgelost)

**Eerste test, op `33d3f74`:**

| Run | Resultaat |
| --- | --- |
| Volledige suite op de gewone export | **20 geslaagd, 209 mislukt**, 3 overgeslagen, 36 niet gestart. 206 keer dezelfde fout van T4, de 3 andere waren een gevolg |
| Zelfde suite op een export met `--no-minify`, om de oorzaak te scheiden | 265 geslaagd, 0 mislukt, 3 overgeslagen |

- **Gevolg:** bij het laden de fout `expo-network.getNetworkStateAsync is not available on web`, en de balk "Geen internet" kwam nooit. Dat brak Story_007 op web.
- **Oorzaak:** `registerWebModule` van Expo bewaart een module onder de naam van haar klasse. Verkleind heetten die van `expo-network` en `expo-image-manipulator` allebei `s`. Sinds `33d3f74` laadde `expo-image-manipulator` eerst, en dus kreeg `expo-network` de verkeerde module. De ontwikkelserver verkleint geen namen en toonde dit niet.
- **Oplossing:** `expo-image-manipulator` staat alleen nog in `photoJpeg.ts`, voor Android. Web gebruikt `photoJpeg.web.ts`.

**Hertest, op `d294e5c`:**

- De nieuwe webbundel bevat nog één zo'n module en geen `ImageManipulator`. Zonder internet staat de balk er.
- **Zelfde gedrag als voorheen:** de code voor web en Android is regel voor regel vergeleken. Alleen de plaats veranderde: breedte 1280, kwaliteit 0,7, JPEG en de foutmelding zijn gelijk. Een Android-bundel bevat de versie met `ImageManipulator` en niet die met een canvas. Niet op een toestel gedraaid.
- **`tests/web-bundle.test.mjs`** faalt op de oude code en slaagt op de nieuwe. Ze leest de broncode, niet de echte export. Ze ziet alleen pakketten met `expo` in de naam, via `dependencies` en in `.web`-bestanden. Ze gebruikt `esbuild`, dat niet zelf in `package.json` staat maar met Vite meekomt. Draai daarom na een nieuw Expo-pakket ook Cypress op een gewone export.

### Criteria

"Geslaagd" bij Automatisch geldt voor de gewone export van `d294e5c`.

| Criterium | Automatisch | Op toestel | Bewijs |
| --- | --- | --- | --- |
| 016 AC1 meteen, na herladen, feed en leden | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 79, 81, 87) | `profile-photo.cy.ts`, en met de echte database in `photo-banner-database.cy.ts` |
| 016 AC2 oude bestand pas na het bewaren weg | Geslaagd | Alleen automatisch getest: het oude bestand in de opslag is niet te zien in de app | `profile-photo.cy.ts`, `storedPhoto.test.ts`. Echte database: het oude bestand is weg |
| 016 AC3 verwijderen | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 94): overal weer de eerste letter. Alleen automatisch getest: dat het bestand weg is | `profile-photo.cy.ts`. Echte database: pad leeg en bestand weg |
| 016 AC4 fouten | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 84, 85): een melding, en de oude foto blijft staan. Alleen automatisch getest: de tekst en de taal van de melding | `profile-photo.cy.ts`, `storedPhoto.test.ts`, `photoTimeout.test.ts` |
| 016 AC5 annuleren en geweigerde camera | **Deels** | Ok, gemeld door Loïc op 29 december 2026 (test 80) | Annuleren: `profile-photo.cy.ts`. De camera bestaat niet op web |
| 016 AC6 knoppen uit | Geslaagd | Alleen automatisch getest: geen gsm-test let op de knoppen tijdens het bewaren | `profile-photo.cy.ts` |
| 016 AC7 talen, weergaven, labels, 48 hoog | Geslaagd, beperkt | Deels ok, gemeld door Loïc op 29 december 2026 (test 90, 91, 92): weergaven, talen en TalkBack. Alleen automatisch getest: knoppen van minstens 48 hoog | `profile-photo.cy.ts`. TalkBack en grote letters niet gebruikt |
| 016 AC8 buitenstaander | Geslaagd | Niet van toepassing | Echte database: test2 als buitenstaander en een bezoeker zonder login krijgen geen link en geen bestand |
| 016 AC9 privacytekst | Geslaagd | Niet getest: de inhoud van de tekst is alleen op de computer nagelezen | Drie talen gelezen en naast de regels gelegd |
| 017 AC1 detail, lijst, herladen | Geslaagd | Ok, gemeld door Loïc op 29 december 2026 (test 82, 83) | `group-banner.cy.ts`. Echte database: alleen voor de maker |
| 017 AC2 lid ziet de banner, zonder knoppen | **Deels** | Ok, gemeld door Loïc op 29 december 2026 (test 86) | Nagebootst en PGlite geslaagd. Echte database: geen knoppen. Dat het lid hem ziet, wacht op 008 |
| 017 AC3 lid wijzigt niets, app meldt een fout | Geslaagd | Niet van toepassing | Echte database: 0 rijen gewijzigd, en het bestand blijft. De melding: `group-banner.cy.ts` |
| 017 AC4 buitenstaander, en na het verlaten | **Deels** | Niet van toepassing | Echte database: buitenstaander en bezoeker krijgen niets. Na het verlaten: alleen PGlite, wacht op 008 |
| 017 AC5 geen vreemd pad | **Alleen lokaal** | Niet van toepassing | PGlite: fout 23514. Wacht op 008 |
| 017 AC6 maker verwijdert zijn account | **Alleen lokaal** | Ok, gemeld door Loïc op 29 december 2026 (test 95) | PGlite: nieuwe maker, banner leeg, en hij kan er een zetten. Wacht op 008 |
| 017 AC7 icoon zonder banner | Geslaagd | Deels ok, gemeld door Loïc op 29 december 2026 (test 93): het icoon zonder banner. Alleen automatisch getest: een banner die niet laadt | `group-banner.cy.ts` |
| 017 AC8 zoals 016 AC2 tot AC7 | Geslaagd, camera **niet** | Deels ok, gemeld door Loïc op 29 december 2026 (test 83, 84, 85, 90 tot 93): vervangen, verwijderen, fouten, weergaven, talen en TalkBack. Alleen automatisch getest: het oude bestand, de knoppen tijdens het bewaren en 48 hoog. **Niet getest:** de camera voor een banner, want test 80 gaat over de profielfoto | `group-banner.cy.ts`, `storedPhoto.test.ts` |
| 017 AC9 privacytekst | Geslaagd | Alleen automatisch getest: de inhoud van de privacytekst | `group-banner.cy.ts`, drie talen gelezen. De zinnen over leden en een nieuwe maker kloppen pas na 008 |

### Overgeslagen tests

Alle drie in `photo-banner-database.cy.ts`, omdat 008 nog niet in Supabase staat:

- "Story_017 AC1, AC4 (008): een lid ziet de banner, en na het verlaten van de groep niet meer"
- "Story_017 AC5 (008): de maker kan geen vreemd of fout pad instellen"
- "Story_017 AC6, BR-67 (008): verwijdert de maker zijn account, dan is de banner leeg en is een ander lid de maker"

### Migratie 008 op PGlite

- Maker en lid lezen de banner. Buitenstaander, anon en wie de groep verliet niet. Lid, buitenstaander en anon wijzigen niets.
- Een lid kan het bestand niet overschrijven of wissen, en niets uploaden in de map van de maker.
- Een vreemd of fout pad geeft 23514. Een groepsnaam gelijk aan een fotopad opent niets. Een echt pad past er niet eens in: een naam telt hoogstens 50 tekens.
- `delete_own_account` (005): het langste lid wordt maker en de banner is leeg, ook bij een oude foute rij en bij een tweede overdracht.
- 008 twee keer na elkaar, en 004, 005 en weer twee keer 008: geen fouten, en de rechten blijven gelijk.
- PGlite bewijst de regels, niet de echte Storage API.

### Testdata

Vóór en na de runs, ook bij de hertest, las ik als test1 en test2 de eigen ratings, zichtbare groepen en leden, profielfoto, eigen bieren en cafés, en de bestanden in de eigen fotomap. Alle momenten zijn gelijk, met 0 ratings en 0 bestanden. Accounts zijn niet op te lijsten met deze rechten: dat de wegwerpaccounts weg zijn, steunt op het opruimen in de tests zelf.

**Zelf te testen:** test 79 tot 95 in `gsm-tests.md`, na 008. Alleen op een gsm te bewijzen: de camera en haar toestemming, bewaren na het wegvegen van de app, een wegvallend netwerk (N63), TalkBack en grote letters. Tot dan blijven Story_016 en Story_017 op Doing. **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.

## Story_018 tot Story_022: feedback van testers (deel 1)

- **Datum:** 28 december 2026, op commit `80f400c` van `feedback-testers`. De code van de app is niet gewijzigd, alleen de specs
- **Stand:** alle automatische tests slagen, maar **AC1 van Story_022 en BR-77 kloppen niet na het joinen van een groep (N69)**. AC5 van Story_021 is op Android niet bewezen, en de review meldt daar een fout (N68). Op een gsm is niets getest. **Bijgewerkt op 29 december 2026:** zie "Alleen op een gsm te testen" hieronder

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 292 van 292 en 112 van 112 |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| Cypress volledig, vóór de aanvulling | 315 geslaagd, 0 gefaald, 3 overgeslagen (008), van 318 |
| Cypress volledig, met 29 nieuwe tests | 344 geslaagd, 0 gefaald, 3 overgeslagen (008), van 347 |
| `npx expo export -p web` | Niet opnieuw gedraaid. Cypress liep op de ontwikkelserver, niet op een export |

### Criteria

| Criterium | Automatisch | Bewijs |
| --- | --- | --- |
| 018 AC1 tot AC4, BR-69 | Geslaagd | `expandable-text.cy.ts` (Home, Mijn ratings), `cafe.cy.ts` (café, nieuw). Topbier volgt met Story_024 |
| 018 BR-70 smal en breed scherm | Geslaagd | `expandable-text.cy.ts`. De letterinstelling van Android niet |
| 019 AC1, AC3 | Geslaagd | `after-post.cy.ts`. Nieuw: ook het café en de foto zijn weg |
| 019 AC2 | Geslaagd | `after-post.cy.ts`, `photo.cy.ts` |
| 019 AC4 | Geslaagd | `after-post.cy.ts`, zonder internet in `offline.cy.ts` |
| 019 AC5 | Geslaagd | `after-post.cy.ts`. Nieuw: twee keer posten geeft precies twee meldingen, en geen derde bij een volgend bezoek |
| 020 AC1 tot AC3 | Geslaagd | `top-beers-row.cy.ts` op 320, 360, 412 en 700. Nieuw: ook met de grote letters van zwart-wit |
| 020 AC4 | **Deels** | Scrollen via code. Met de vinger niet |
| 021 AC1 tot AC3, BR-74, BR-75 | Geslaagd | `cafe.cy.ts`. Nieuw: `feeds-database.cy.ts` leest een echt café. Een rating van een vreemde is alleen nagebootst |
| 021 AC4 | Geslaagd | `cafe.cy.ts`. Nieuw: de echte database geeft voor een fout en een onbekend id "Café niet gevonden" |
| 021 AC5 | **Web geslaagd, Android niet bewezen** | `cafe.cy.ts`, `safe-area.cy.ts`. Zie N68 |
| 022 AC1, BR-76 tot BR-78 | **Gefaald na het joinen** | Verder geslaagd in `feeds.cy.ts` en `feeds-database.cy.ts`. Zie N69 |
| 022 AC2 tot AC4 | Geslaagd | `feeds.cy.ts`. Nieuw: ook fout en terugkeren in een groep, en een andere groep begint leeg |
| 022 AC5 | Geslaagd | `feeds.cy.ts`. "Meer laden" antwoordt nu echt na de tik op de andere chip (N71) |
| 022 AC6 | Geslaagd | `feeds.cy.ts` |
| 022 AC7 | Geslaagd via een andere tab | `feeds.cy.ts`, `cafe.cy.ts`. Een rating openen volgt met Story_023 |
| DoD-3, DoD-9 | Geslaagd | Nieuw: café en Home in alle 9 combinaties van taal en weergave, op 320 en 360 breed, ook met een fout. Knoppen minstens 48 hoog. Groep en Mijn ratings niet in alle 9 |

### Fouten in de app

- **N69, nagespeeld in de app: na het joinen ontbreken ratings op Home.** Stappen: Home toont alle 10 ratings van Alfa. Word lid van Beta met 50 ratings en ga terug naar Home. Verwacht: na "Meer laden" alle 60. Resultaat: 25 kaarten en geen "Meer laden". Een losse proef, niet in git omdat ze faalt. Development neemt ze op bij de oplossing.
- **N68, de Android-terugknop in een lus:** niet nagespeeld, want die knop bestaat niet op web.

### Twee tests die één keer faalden: de test, niet de app

In drie herhalingen van beide specs naast elkaar faalde er geen (3 keer 32 van 32). Met een kunstmatige vertraging kwam precies dezelfde fout terug.

| Test | Oorzaak | Aanpassing |
| --- | --- | --- |
| `photo.cy.ts`, "een nieuwe foto vervangt de vorige" | De test wachtte op een voorbeeld, maar dat van de eerste foto stond er al. Ze postte soms voor de tweede foto er was | Wacht tot het voorbeeld een andere foto toont |
| `profile-photo.cy.ts`, "een late lading van Home" | De test verving het trage antwoord soms voor de app de foto vroeg. Ze kon ook slagen met de aanvraag van Profiel | Wacht tot Home de foto vraagt, en ga dan pas weg |

Met dezelfde vertraging slagen ze nu, en ook drie keer na elkaar zonder (3 keer 32 van 32).

### Alleen op een gsm te testen

De Android-terugknop vanaf het café, Instellingen en na het posten (na N68), "Meer tonen" met de grootste letters van Android, de toppers met de vinger, en TalkBack op de pijl, "Meer tonen" en de melding op Home. **Bijgewerkt op 29 december 2026:** Loïc meldde als ok: de terugknop vanaf het café (test 97) en Instellingen (65), "Meer tonen" met grote letters (108), en de toppers met de vinger (99). **Niet getest op een gsm:** de terugknop na het posten, en TalkBack op "Meer tonen" en de melding op Home. De pijl is weg sinds Story_029.

## Story_023 en Story_024, en hertest van N69 en N70 (deel 2)

- **Datum:** 28 december 2026, op commit `51188b6` van `feedback-testers`. Alleen specs gewijzigd
- **Stand:** alle criteria slagen op web, en N69 en N70 zijn opgelost. **Een nieuwe fout: N72.** Op een gsm is niets getest. **Bijgewerkt op 29 december 2026:** zie "Alleen op een gsm te testen" hieronder

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 316 van 316 en 112 van 112 |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| Cypress volledig, met 8 nieuwe tests | 396 geslaagd, 0 gefaald, 3 overgeslagen (008), van 399 |
| `npx expo export -p web` | Niet zelf gedraaid. Development meldt geslaagd |

| Punt | Automatisch | Bewijs |
| --- | --- | --- |
| N69 en 022 AC1, BR-77 na het joinen | **Opgelost** | `feeds.cy.ts`: na het joinen van Beta zijn alle 60 ratings te bereiken |
| N70 trage post | **Opgelost** | `after-post.cy.ts`: geen sprong uit een groep, en geen melding voor een ander account |
| N68 en 021 AC5, Android-terugknop | Alleen in unit tests | `backNavigation.test.ts` met de echte router. De knop zelf niet |
| 023 AC1 | Geslaagd | `rating-detail.cy.ts` |
| 023 AC2 | Geslaagd | `rating-detail.cy.ts`. Nieuw: zonder foto, commentaar of café valt alleen dat deel weg, zonder leeg vak |
| 023 AC3, BR-80 | Geslaagd | `rating-detail.cy.ts`. Nieuw: een weggevallen verbinding geeft "Opnieuw proberen", en dat lukt daarna |
| 023 AC4 | Web geslaagd, Android niet | `rating-detail.cy.ts` |
| 023 AC5 | Geslaagd | Nieuw: ook een laat antwoord van de eerste rating komt niet op het scherm van de tweede |
| 023 AC6 | Geslaagd | `rating-detail.cy.ts` |
| 023 BR-79, echte database | Geslaagd | Nieuw, `rating-detail-database.cy.ts`: een buitenstaander en een groepsgenoot krijgen een leeg antwoord voor wat ze niet mogen zien. De auteur opent ook zijn niet gedeelde rating |
| 024 AC1, AC2, AC4, AC5, BR-81, BR-82 | Geslaagd | `top-beer.cy.ts` |
| 024 AC3 | Geslaagd | `top-beer.cy.ts`. Nieuw, echte database: een buitenstaander ziet niemand bij het bier, een groepsgenoot wel |
| DoD-3, DoD-9 | Geslaagd | Beide schermen in alle 9 combinaties van taal en weergave, op 320 en 360 breed, met inhoud, fout en niet gevonden. Nieuw: ook een kale rating, en kaarten van minstens 48 hoog |

### Fout in de app

**N72, nagespeeld op web:** ververs `/groepen/<id>`, tik op Home, dan op Groepen en dan op de pijl. Verwacht: de lijst met groepen (Story_002, AC4). Resultaat: Home. Volgens de review helpt opnieuw proberen niet, dat is hier niet getest. De proef faalt en staat daarom niet in git.

### Alleen op een gsm te testen

De Android-terugknop: vanaf een detail naar de lijst, van detail naar topbier naar Home, en op Home uit de app. TalkBack op de kaarten en toppers (N73). **Bijgewerkt op 29 december 2026:** Loïc meldde test 96, 98 en 107 als ok.

## Story_025 en Story_026, en hertest van N72 tot N74 (deel 3)

- **Datum:** 28 december 2026, op commit `7d65695` van `feedback-testers`. Alleen specs gewijzigd
- **Stand:** alle tests slagen, en N72 en N74 zijn opgelost. **Eén fout: N75, een vorig account komt terug.** Echte likes zijn niet getest, want 009 is niet uitgevoerd in Supabase. Op een gsm is niets getest. **Bijgewerkt op 29 december 2026:** zie de laatste regel van dit deel

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 351 van 351 en 112 van 112 |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| Cypress volledig, met 11 nieuwe tests | 458 geslaagd, 0 gefaald, 8 overgeslagen (3 op 008, 5 op 009), van 466 |
| `009_likes.sql` op PGlite, na 001 tot 008 | Script van development en 5 eigen controles geslaagd |
| `npx expo export -p web` | Niet zelf gedraaid. Development meldt geslaagd |

| Punt | Automatisch | Bewijs |
| --- | --- | --- |
| N72, N74 | **Opgelost** | `safe-area.cy.ts` volgt het scenario van N72. N74 alleen in `backNavigation.test.ts` |
| N73 | Label opgelost, TalkBack niet getest | `rating-detail.cy.ts`, `top-beer.cy.ts` |
| 025 AC1 | Geslaagd | `likes.cy.ts`. Nieuw: ook bij een topper, en liken, meteen het detail openen en terugkeren |
| 025 AC2 | Geslaagd | Nieuw: tien tikken met 40 ms ertussen. Scherm en nagebootste database zijn daarna gelijk, ook na herladen |
| 025 AC3 | Geslaagd | Nieuw: ook als de fout pas op het detail komt, en als de tabel dan ontbreekt |
| 025 AC4, BR-86 | Geslaagd, nagebootst | Nieuw: drie buitenstaanders staan er elk als "Onbekend" |
| 025 AC5, BR-83 tot BR-85 | **Alleen lokaal** | PGlite. Eigen controles: na het stoppen met delen ziet die groep de likes niet meer, en verwijderen zonder filter raakt alleen eigen likes. De 5 tests op de echte database wachten op 009 |
| 025 AC6, BR-87 | Geslaagd | 404 op twee manieren, 500 en een netwerkfout, en de echte database zonder 009. Twee keer uitvoeren: PGlite |
| 025 AC7, 026 AC6 | Geslaagd | `likes.cy.ts`, `intro.cy.ts`, drie talen |
| Ander account, eigen hartjes | Geslaagd | Nieuw: ook met een like die nog onderweg is |
| 026 AC1, AC2, AC4, BR-88 | Web geslaagd, Android-terugknop niet | `intro.cy.ts` |
| 026 AC3 | Geslaagd | Nieuw: ook als het netwerk wegvalt en het account daarna twee keer wisselt |
| 026 AC5 | Geslaagd na 009 | Zonder 009 noemt de uitleg een hartje dat er niet is (N77) |
| 026 BR-89 | Geslaagd | Nieuw: een laat antwoord over het vorige account opent niets bij het volgende |
| DoD-9 | Geslaagd | Likes en uitleg in alle 9 combinaties van taal en weergave op 320 breed |

### Fout in de app

**N75, twee keer nagespeeld in de app met een antwoord na 5 seconden.** Anna sluit de uitleg en logt uit voor dat antwoord er is.

- **Daarna herladen:** verwacht login, maar Anna is weer ingelogd.
- **Bert logt intussen in:** verwacht dat zijn aanvragen met zijn account gaan, maar ze gaan met het token van Anna. Los dit op voor de testers de app krijgen. De proef faalt en staat niet in git.

Alleen op een gsm te testen: likes na 009, de uitleg met de Android-terugknop, en TalkBack op het hartje, het aantal en de uitleg. **Bijgewerkt op 29 december 2026:** Loïc meldde test 101 tot 105 en 107 als ok.

## Story_027, hertest van N75 tot N78, en eindstand van de feedback van testers

- **Datum:** 29 december 2026, op commit `e9060ec` van `feedback-testers`
- **Stand:** alle automatische tests slagen en er staan geen fouten meer open. Op een gsm is niets getest. **Bijgewerkt op 29 december 2026:** Loïc meldde test 96 tot 108 als ok

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 370 van 370 en 112 van 112 |
| `npx tsc --noEmit` | Alleen de bekende TS2307 |
| Cypress volledig | 486 geslaagd, 0 gefaald, 8 overgeslagen (3 op 008, 5 op 009), van 494 |
| `npx expo export -p web` | Geslaagd |
| `009_likes.sql`, twee keer, op een echte Postgres met PostgREST 12, 13 en 14 | De feeds laden nog en de rechten kloppen. Met (rating_id, user_id) als primaire sleutel faalt elke feed (PGRST201) |
| Testaccount uit de README | Inloggen lukt en de feed toont 6 ratings. Geen toppers of hotspot, want er zijn geen recente ratings. Niets gewijzigd aan het account |

| Reviewpunt | Stand | Bewijs |
| --- | --- | --- |
| N75 | Opgelost | `account-switch.cy.ts`: Anna wijzigt iets en logt uit, Bert logt in. Ook bij een naamswijziging en na herladen |
| N76 | Opgelost | `likes.cy.ts`: na 15 seconden zonder antwoord springt het hartje terug |
| N78 | Opgelost | `account-switch.cy.ts` en `avatarStore.test.ts` |

| Punt | Stand op web | Bewijs |
| --- | --- | --- |
| 1 Commentaar inklappen | Geslaagd | `expandable-text.cy.ts` |
| 2 Na opslaan naar Home | Geslaagd | `after-post.cy.ts` |
| 3 Pijl bij de toppers | Geslaagd | `top-beers-row.cy.ts` |
| 4 Hotspot opent het café | Geslaagd | `cafe.cy.ts` |
| 5 Feeds van al mijn groepen en van één groep | Geslaagd | `feeds.cy.ts`, `feeds-database.cy.ts` |
| 6 Rating in detail | Geslaagd | `rating-detail.cy.ts`, `rating-detail-database.cy.ts` |
| 7 Wie ratete een topper | Geslaagd | `top-beer.cy.ts` |
| 8 Likes | Geslaagd met een nagebootste server. **In Supabase pas te testen na 009** | `likes.cy.ts`, `likes-database.cy.ts` |
| 9 Uitleg | Geslaagd | `intro.cy.ts` |
| Eisen: Instellingen, UX, .adf en agents in git | Geslaagd | `settings.cy.ts`, `consistency.cy.ts`, unit tests |

De tests voor een gsm staan in `gsm-tests.md`, test 96 tot 108.

## Story_028: Een korter groepsscherm

- **Datum:** 29 december 2026, op `opdracht-2-native`

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 370 van 370 geslaagd. Bij `node --test` faalde 1 test in `primitives.test.mjs`, na aanpassing geslaagd |
| Cypress, alles | 492 van 496 geslaagd, 0 overgeslagen. De 4 andere tests, in `group-qr.cy.ts` en `language.cy.ts`, zijn aangepast aan de pop-up. Beide bestanden slagen daarna |
| `npx tsc --noEmit` | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd |
| Migraties 008 en 009 | Uitgevoerd in Supabase. De 8 tests die erop wachtten, slagen nu in de echte database |

Nog te testen op een gsm: test 109 tot 111 in `gsm-tests.md`, vooral het scannen van de kleinere QR-code. **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.

## Story_029: Periode op Home en kleine verbeteringen

- **Datum:** 29 december 2026, op `opdracht-2-native`

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | Alles geslaagd |
| Cypress, alles | 496 van 496 geslaagd, 0 overgeslagen |
| `npx tsc --noEmit` | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd |

Nog te testen op een gsm: test 99, 112 en 113 in `gsm-tests.md`. **Bijgewerkt op 29 december 2026:** gemeld door Loïc als ok.

## Kort getest op een gsm door Loïc

- **Gemeld op:** 29 december 2026. Build en datum van uitvoering zijn niet genoteerd
- **Toestel:** OnePlus Nord 3 5G met Android 16, en twee Samsungs en een Nokia (modellen niet genoteerd)
- **In orde:** alle genummerde gsm-tests, hier en in `gsm-tests.md`
- **Bron:** de melding van Loïc zelf. `adf-testing` heeft dit niet nagekeken en er zijn geen waarnemingen per test
- **Oudere verslagen hierboven** blijven staan zoals ze toen waren. Alleen de kolom "Op toestel" is bijgewerkt, en waar nodig staat er "Bijgewerkt op 29 december 2026" bij

## De zes eisen van de opdracht

- **Datum:** 29 december 2026, op commit `937e7c7` van `opdracht-2-native`. Alleen dit bestand gewijzigd
- **Stand:** geen enkele eis is "niet in orde" en de code heeft geen blokkerende fout. **Nog niet klaar om in te dienen:** de link naar de Android-build ontbreekt (V1) en de laatste commits staan nog niet op GitHub. **Later op 29 december 2026 opgelost:** de build is gemaakt, de link staat in de README, en Loïc meldde inloggen (live site en build) en een rating met foto (build) als ok
- **Manier:** de code gelezen en doorzocht. Niet ingelogd, geen build gemaakt en de app niet geopend

| Controle | Resultaat |
| --- | --- |
| `npx tsc --noEmit` | 25 fouten, allemaal de bekende TS2307 in `*.stories.tsx` |
| `npm run test:unit` | 375 van 375 geslaagd |
| `node --test tests/*.test.mjs` | 112 van 112 geslaagd |
| `npx expo export -p web`, zonder `.env` | Geslaagd. Dat bewijst dat de webversie bouwt, niet dat ze met Supabase werkt |
| Cypress | **Niet gedraaid.** De review van Story_028 en Story_029 vond geen blokkerend of belangrijk probleem. De laatste volledige run staat bij Story_029: 496 van 496 |

| Eis | Oordeel | Bewijs | Wat ontbreekt |
| --- | --- | --- | --- |
| 1 Werkende app | In orde met opmerking | De controles hierboven. Op een gsm geldt alleen de melding van Loïc in `gsm-tests.md`, zonder genoteerde build | De nieuwe Android-build, en een korte controle van die build |
| 2 Inloggen met het account uit de README | In orde met opmerking | `README.md`, "Testaccount": e-mail, wachtwoord, waar het werkt en de waarschuwing om het niet te verwijderen. De login zit in `app/login.tsx`, `src/state/useAuthStore.ts` en `src/services/authService.ts` | **Loïc moet de login zelf nog proberen**, op de live PWA en in de nieuwe build |
| 3 `.adf` en agents gecommit | In orde met opmerking | `git ls-files`: 21 bestanden in `.adf`, 9 agents in `.github/agents` en 9 in `.claude/agents`. Features in `stories.md`, ontwikkeling in `development-summary.md`, tests in `test-results.md` en `gsm-tests.md` | 11 commits staan alleen lokaal. De lector ziet ze pas na een push. Zie ook V7 |
| 4 Native functie, met uitleg in de README | In orde met opmerking | Camera (`photoService.ts`), locatie (`locationService.ts`) en QR (`cameraService.ts`, `scan.tsx`). De stappen en meldingen in de README komen overeen met de code | V2. De stappen zijn hier niet op een gsm uitgevoerd |
| 5 Consistente UX en UI | In orde met opmerking | Losse kleuren buiten `src/theme`: geen. Vaste maten van knoppen: minstens 48. Elke echte knop heeft een label en een rol. Drie talen met dezelfde sleutels en variabelen. Drie weergaven via één palet. Elk scherm dat gegevens laadt, heeft een laad-, fout- en lege of "niet gevonden"-staat | V3 tot V6, en N79 tot N85 uit `code-review.md` |
| 6 Instellingenscherm | In orde | `app/(app)/instellingen.tsx`: naam en foto (via Profiel), weergave, taal en de uitleg. Te openen met het tandwiel op Profiel | Niets |

### Schoolregels

| Regel | Resultaat |
| --- | --- |
| Geen `never` of `any` | Geen gevonden in `app/` en `src/` |
| Geen `null` | Alleen waar React, Expo of Supabase het vraagt: 3 refs, `useAppFonts.ts` en `secureSessionStorage.ts`. Zie V8 |
| Geen `as` zonder reden | Geen type-omzettingen. Wel 5 keer `as const` zonder commentaar, in `DeleteAccountConfirm.tsx`, `Avatar.tsx` en `formatDate.ts`. Story_011 (AC4) telt dat niet mee |
| Supabase alleen in `src/services` | In orde |

### Gevonden punten

| # | Ernst | Punt | Waar |
| --- | --- | --- | --- |
| V1 | **Belangrijk, voor het indienen**. **Opgelost op 29 december 2026** | De link naar de Android-build ontbreekt. Stap 1 van het installeren verwijst ernaar | `README.md:6`. Haal na de build ook de melding op regel 20 weg |
| V2 | Klein | Wie eerst de cameratest doet, krijgt bij het scannen geen vraag om toestemming meer. Stap 2 tot 4 kloppen dan niet. Bij de locatie staat zo een zin er wel **Opgelost op 29 december 2026** | `README.md:179` |
| V3 | Klein | Mislukt het verversen terwijl er al gegevens staan, dan blijven die staan zonder melding. Zonder internet is er wel de balk, bij een fout van de server niets. Oude gegevens laten staan is een keuze, de stilte valt op bij trekken op Home | `app/(app)/index.tsx:121`, `mijn-ratings.tsx:95`, `groepen/index.tsx:127`, `groepen/[id].tsx:147`, `src/hooks/useRatingFeed.ts:72` |
| V4 | Klein | Trekken om te verversen werkt alleen op Home, niet op Ratings, Groepen, een groep of een café. Die laden wel opnieuw als je ze opent | `app/(app)/index.tsx:216` |
| V5 | Klein | Titels zijn niet overal een kop voor de schermlezer: niet in de kaarten van de scanner en niet in lege staten | `app/(app)/groepen/scan.tsx:152` en `:168`, `src/components/primitives/EmptyState.tsx:16` |
| V6 | Klein | Na een definitieve weigering heeft de foto een knop "Open instellingen". De scanner en de locatie hebben alleen tekst. De scanner merkt een nieuwe toestemming pas als je hem opnieuw opent (al bekend als N15) | `app/(app)/groepen/scan.tsx:67` en `:119`, `src/components/LocationField.tsx` |
| V7 | Klein. **Opgelost op 29 december 2026** | `documentation.md` noemt Story_028 en Story_029 niet. In de README staat de melding van de gsm-tests onder "Nog niet bewezen" | `documentation.md:3`, `:20` en `:39`, `README.md:261` |
| V8 | Klein | Drie vergelijkingen met `null` hebben geen reden erbij. Expo geeft daar `null` terug | `src/services/secureSessionStorage.ts:39`, `:53` en `:63` |

V2 tot V6 komen uit het lezen van de code en zijn niet nagespeeld.

### Risico

**Alleen Android:** Loïc besliste dat op 22 december 2026 (OQ-03). In de repo staat geen antwoord van de lector. Vraagt de opdracht ook iOS, dan is eis 1 niet volledig. **Later op 29 december 2026** meldde Loïc dat alleen Android verplicht is, dus dit punt is vervallen.

### Nog te doen door Loïc

1. Maak de Android-build en zet de link in de README.
2. Log in met het testaccount, op de live PWA en in de nieuwe build.
3. Zet de laatste commits op GitHub.

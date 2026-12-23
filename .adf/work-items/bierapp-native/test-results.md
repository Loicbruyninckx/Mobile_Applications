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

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

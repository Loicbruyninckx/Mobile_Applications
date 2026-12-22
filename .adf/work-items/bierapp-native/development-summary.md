# Development summary: bierapp-native

## Story_001: Ingelogd blijven na een herstart (taak 1)

- **Datum:** 22 december 2026
- **Status:** gebouwd, **nog te testen op toestel**

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `package.json`, `package-lock.json` | 10 pakketten uit taak 1, versies voor SDK 52 | Android-build |
| `app.json` | `android.package`, plugins met Nederlandse uitleg, microfoon en achtergrondlocatie geblokkeerd | Android-build |
| `eas.json` | `preview` maakt een `.apk`. `development` en `preview` kiezen hun EAS-omgeving | Android-build |
| `src/services/secureSessionStorage.ts` | Nieuw: bewaart de sessie in stukken in SecureStore | AC1 tot AC4, BR-01, BR-02 |
| `src/services/supabaseClient.ts` | Op native: de adapter, `detectSessionInUrl: false` en token vernieuwen via `AppState` | AC1, AC6, BR-03 |
| `src/services/authService.ts` | Nieuw: `onSessionRefreshed`, alleen op native | AC5 |
| `src/state/useAuthStore.ts` | Herstelt de gebruiker na een vernieuwde sessie | AC5 |

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1 herstart | Script: nieuwe Supabase-client leest de bewaarde sessie | Geslaagd, **nog te testen op toestel** |
| AC2 grote sessie | Script: meer dan 9000 bytes, met een emoji rond de grens van een stuk | Geslaagd, **nog te testen op toestel** |
| AC3 deel ontbreekt | Script: een stuk of het aantal weg, of onleesbaar, geeft `null` | Geslaagd, **nog te testen op toestel** |
| AC4 uitloggen | Script: na `signOut` is de opslag leeg | Geslaagd, **nog te testen op toestel** |
| AC5 offline gestart | Script: `TOKEN_REFRESHED` komt nadat het netwerk terug is. De koppeling met de store is niet getest | Deels, **nog te testen op toestel** |
| AC6 web | Cypress `login.cy.ts` | 3 van 3 geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export -p web` | Alleen de 21 bekende TS2307-fouten, export geslaagd |
| Build | `npx expo export -p android`, `npx expo install --check`, `npx expo-doctor` | Geslaagd. Doctor meldt alleen het bestaande conflict met de scriptnaam `storybook` |

Het script gebruikte de echte adapter en Supabase-client, met een nagebootste SecureStore en een nagebootst netwerk. Het staat niet in de repo, want er is geen unit-testframework en een nieuw framework valt buiten de story. De andere Cypress-tests zijn niet uitgevoerd.

### Nog te testen op toestel

1. Inloggen, de app wegvegen en opnieuw openen: je ziet meteen Home.
2. Uitloggen, wegvegen en openen: je ziet het loginscherm.
3. Inloggen met een account met een emoji in de gebruikersnaam en de app herstarten.
4. Inloggen, de app sluiten en wachten tot het token verlopen is (standaard 1 uur). Open in vliegtuigmodus, wacht op het loginscherm en zet het internet weer aan: je komt vanzelf op Home.
5. Bij de app-info van Android staan geen microfoon en geen locatie "altijd toestaan".

### Aandachtspunten

- **Offline starten met een verlopen token is traag.** Supabase blijft ongeveer 25 seconden proberen, zolang zie je de spinner. Daarna komt het loginscherm. Is het internet terug, dan duurt het herstel tot ongeveer anderhalve minuut. Dat zijn vaste tijden in Supabase.
- **Android toont onze uitleg niet in de toestemmingsvraag.** De teksten in `app.json` verschijnen alleen op iOS. Op Android moet de uitleg in de app zelf staan. Dat hoort bij Story_003 tot Story_006.
- **Uitloggen zonder internet met een verlopen token** geeft de bestaande foutmelding en de sessie blijft bewaard.

### Technische aannames

- De adapter voert opslagacties één voor één uit. Supabase gebruikt op native geen eigen lock en zou anders kunnen lezen tijdens het schrijven.
- `environment` in `eas.json` is toegevoegd, zodat een build de variabelen gebruikt die op expo.dev bij die omgeving staan.

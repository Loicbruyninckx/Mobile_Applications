# Development summary: bierapp-native

Bijgewerkt op 29 december 2026. De status bovenaan een story geldt nu. "Nog te testen", "niet getest" en "niet uitgevoerd" verderop in een story beschrijven de stand op het moment van dat verslag. Wat er per gsm-test te zien was, is niet genoteerd (zie `gsm-tests.md`).

## Story_001: Ingelogd blijven na een herstart (taak 1)

- **Datum:** 22 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn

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
| `app/(app)/profiel.tsx` | Toont een foutmelding als uitloggen mislukt (review N2) | AC4 |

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

### Opgelost na de code review (N1 en N2)

- **N1, `secureSessionStorage.ts`:** een leesfout op het aantal telt nu als "aantal onbekend". Een onleesbaar stuk telt als een stuk dat bestaat en gewist moet worden. De zoeklus stopt bij het eerste ontbrekende stuk, of na 100 onleesbare stukken na elkaar. Fouten bij het schrijven of wissen zelf blijven gemeld.
- **N2, `profiel.tsx`:** mislukt uitloggen toont een Nederlandse melding onder de knop.

| Controle | Resultaat |
| --- | --- |
| Script: inloggen en uitloggen bij een onleesbaar aantal, een onleesbaar stuk, beide, alle stukken en alles onleesbaar | Geslaagd. Na uitloggen is de opslag leeg, na inloggen is de sessie heel en zijn er geen oude stukken |
| Hetzelfde script zonder leesfout, en op de code van voor de fix | Zonder leesfout geslaagd. De oude code faalt bij een onleesbaar aantal en als alle stukken onleesbaar zijn |
| Script: schrijf- en wisfouten, ook samen met een leesfout | Telkens de Nederlandse fout. Opnieuw wissen lukt daarna |
| Script: uitloggen zonder internet, met een geldig en een verlopen token | Zoals beschreven bij Aandachtspunten |
| Tijdelijke Cypress-test op web: uitloggen met een verlopen token en geblokkeerde vernieuwing | Melding zichtbaar op Profiel |
| Cypress `login.cy.ts` | 3 van 3 geslaagd |
| `npx tsc --noEmit`, `npx expo export -p web` | Alleen de 21 bekende TS2307-fouten, export geslaagd |

Het script gebruikte een nagebootste SecureStore en een nagebootst netwerk. Het script en de tijdelijke test staan niet in de repo. **Nog te testen op toestel.**

### Nog te testen op toestel

1. Inloggen, de app wegvegen en opnieuw openen: je ziet meteen Home.
2. Uitloggen, wegvegen en openen: je ziet het loginscherm.
3. Inloggen met een account met een emoji in de gebruikersnaam en de app herstarten.
4. Inloggen, de app sluiten en wachten tot het token verlopen is (standaard 1 uur). Open in vliegtuigmodus, wacht op het loginscherm en zet het internet weer aan: je komt vanzelf op Home.
5. Inloggen, wachten tot het token verlopen is en uitloggen in vliegtuigmodus: na ongeveer 25 seconden zie je de melding op Profiel.
6. Bij de app-info van Android staan geen microfoon en geen locatie "altijd toestaan".

### Aandachtspunten

- **Offline starten met een verlopen token is traag.** Supabase blijft ongeveer 25 seconden proberen, zolang zie je de spinner. Daarna komt het loginscherm. Is het internet terug, dan duurt het herstel tot ongeveer anderhalve minuut. Dat zijn vaste tijden in Supabase.
- **Android toont onze uitleg niet in de toestemmingsvraag.** De teksten in `app.json` verschijnen alleen op iOS. Op Android moet de uitleg in de app zelf staan. Dat hoort bij Story_003 tot Story_006.
- **Uitloggen zonder internet** hangt af van het token:
  - **Nog geldig:** de sessie is meteen van het toestel gewist en je ziet het loginscherm.
  - **Verlopen:** na ongeveer 25 seconden staat op Profiel "Er ging iets mis. Controleer je internetverbinding en probeer opnieuw." Je blijft ingelogd en de sessie blijft bewaard. Supabase onthoudt de mislukking 60 seconden. Opnieuw uitloggen lukt dus pas daarna, ook als het internet al terug is.
- **De melding op Profiel wordt niet vanzelf voorgelezen**, terwijl `design.md` dat vraagt voor nieuwe foutmeldingen. De primitive `Text` ondersteunt `accessibilityLiveRegion` nog niet.

### Technische aannames

- De adapter voert opslagacties één voor één uit. Supabase gebruikt op native geen eigen lock en zou anders kunnen lezen tijdens het schrijven.
- `environment` in `eas.json` is toegevoegd, zodat een build de variabelen gebruikt die op expo.dev bij die omgeving staan.

## Story_002: Alles zichtbaar naast notch, statusbalk en toetsenbord (taak 2)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `src/components/primitives/Screen.tsx` | Houdt de veilige zone bovenaan vrij, scrollend en niet-scrollend. Met `safeAreaBottom` ook onderaan | AC1, AC2, BR-04, BR-06 |
| `app/login.tsx`, `app/(app)/_layout.tsx` | `safeAreaBottom` op login en het laadscherm, want die hebben geen tabbalk | AC1 |
| `app/(app)/groepen/[id].tsx` | De terugknop op het scherm en die van Android gaan altijd naar Groepen | AC4 |
| `app/(app)/profiel.tsx` | Een `testID` voor de test | AC1 |
| `cypress/e2e/safe-area.cy.ts`, `cypress/support/fakeBackend.ts` | Nieuw: 6 tests met een nagebootste Supabase, dus zonder account of wijzigingen in de database | AC1, AC2, AC4, AC5 |
| `src/components/primitives/Screen.stories.tsx`, `.storybook/main.ts` | Story voor `safeAreaBottom`. Storybook kiest nu de webversie van bestanden, anders bouwt het niet meer | Storybook |

- **Ruimte boven de scrollinhoud:** de veilige zone zit rond de `ScrollView`, niet erin. Zo schuift er bij het scrollen ook niets onder de statusbalk.
- **Terugknop:** een groep openen via de hotspot op Home en teruggaan bracht je naar Home, of naar een groep die nog openstond. Dat is opgelost, ook op web.
- **Toetsenbord:** geen code nodig. Expo SDK 52 gebruikt op Android standaard `adjustResize`: het scherm krimpt als het toetsenbord opent. "Post rating" staat buiten de scrollinhoud en blijft dus boven het toetsenbord staan.

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1, AC2 veilige zones | `safe-area.cy.ts` met een nagebootste zone van 40 boven en 24 onder, op de zeven schermen | Geslaagd, **nog te testen op toestel** |
| AC3 toetsenbord | Alleen nagekeken in de Android-template van SDK 52 en de code | **Nog te testen op toestel** |
| AC4 terugknop | `safe-area.cy.ts` met de knop op het scherm: vanaf Groepen, vanaf de hotspot, met een andere groep open en via een link | Geslaagd. De Android-knop roept dezelfde functie op, **nog te testen op toestel** |
| AC5 web | Schermafbeeldingen van voor en na op 360 px: login, registreren en de zes schermen na het inloggen | Pixel voor pixel gelijk |
| DoD-1 | Cypress `login.cy.ts` | 3 van 3 geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export -p web` en `-p android` | Alleen de 21 bekende TS2307-fouten, exports geslaagd |
| Storybook | Build, en alle stories voor en na vergeleken | Geen nieuwe fouten |

De nieuwe test faalt op de oude code bij de veilige zones en de hotspot. `join-group.cy.ts` en `rate-beer.cy.ts` zijn niet uitgevoerd, want die wijzigen de echte database.

### Nog te testen op toestel

1. Login, Home, Toevoegen, Mijn ratings, Groepen, groepsdetail en Profiel: niets onder de statusbalk of notch, en geen dubbele lege strook boven of onder.
2. Scrollen op Home en Mijn ratings: niets schuift onder de statusbalk, en de laatste kaart is volledig zichtbaar.
3. Inloggen en registreren met het toetsenbord open: elk veld en de knop zijn bereikbaar.
4. Toevoegen: typ een review en een nieuw café. Het veld blijft zichtbaar en "Post rating" staat boven het toetsenbord.
5. Android-terugknop op een groep, geopend vanaf Groepen en vanaf de hotspot op Home: je komt op Groepen.
6. Navigatie met gebaren en met drie knoppen: de tabbalk en de onderste knoppen op login blijven vrij.

### Aandachtspunten

- **Nieuw scherm zonder tabbalk?** Zet `safeAreaBottom` op `Screen`. Dat geldt voor de privacyverklaring (Story_010).
- **Offline balk (Story_007):** `design.md` vraagt dat `Screen` bovenaan geen ruimte houdt als de balk zichtbaar is. Dat kan `Screen` nog niet.
- **Toetsenbord op Toevoegen:** de tabbalk en "Post rating" blijven boven het toetsenbord staan. Op een kleine gsm blijft er minder plaats over voor het veld.
- **Storybook:** 12 stories met iconen (`Icon`, `InputField`, `Nav` en `NavItem`) tonen een fout. Dat was al zo voor deze story.
- `.adf/project-context.md` noemt de veilige zone en het toetsenbord nog als open punten. Bijwerken hoort bij de rol `adf-context`.

### Opgelost: geen lettertypes en iconen op Android

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Oorzaak:** `expo-asset` downloadt elk lettertype naar een tijdelijke map en heeft daarvoor de native module `expo-file-system` nodig. Dat pakket stond in `node_modules/expo/node_modules`, waar Expo niet naar native modules zoekt. Het zat dus niet in de Android-build. Melding op de gsm: `Module 'expo.modules.interfaces.filesystem.AppDirectories' not found`.

| Bestand | Wijziging |
| --- | --- |
| `package.json`, `package-lock.json` | `expo-file-system` rechtstreeks toegevoegd, dezelfde versie als voordien (18.0.12) |
| `src/hooks/useAppFonts.ts` | Nieuw: laadt Inter, Space Grotesk en Ionicons. Op Android wacht de app tot ze klaar zijn, het laden mislukt of er 5 seconden voorbij zijn |
| `app/_layout.tsx` | Toont tijdens het wachten hetzelfde laadscherm als na het inloggen |
| `cypress/e2e/fonts.cy.ts` | Nieuw: 2 tests op web |

| Controle | Resultaat |
| --- | --- |
| `expo-modules-autolinking resolve` voor Android | `expo-file-system` staat nu in de lijst, voordien niet |
| Tijdelijke webexport die wacht zoals Android: laden lukt, mislukt en blijft hangen | Geslaagd. Bij hangen verschijnt de app na 5 seconden |
| Cypress `fonts.cy.ts` en `safe-area.cy.ts` | 2 van 2 en 9 van 9 geslaagd |
| `npx tsc --noEmit`, `npx expo export` voor web en Android | Alleen de 21 bekende TS2307-fouten, exports geslaagd |
| `npx expo install --check`, `npx expo-doctor` | Versies kloppen. Doctor meldt alleen het bestaande conflict met `storybook` |

- **Nieuwe build nodig:** `expo-file-system` bevat Android-code. Tot dan start de bestaande build met het standaardlettertype en zonder iconen.
- **Ook nodig voor taak 3:** `expo-camera` en `expo-image-picker` gebruiken dezelfde tijdelijke map.
- **Nog te testen op toestel:** lettertypes en iconen op elk scherm, en dat de app na het laadscherm vanzelf opent.
- **Technische aanname:** 5 seconden is de langste wachttijd.

### Opgelost na de Tussencontrole (punt 2)

- **Datum:** 23 december 2026
- **Probleem:** mislukten de lettertypes, dan startte de app zonder enig spoor.

| Bestand | Wijziging |
| --- | --- |
| `src/hooks/useAppFonts.ts` | Schrijft een fout naar de console als het laden mislukt, en ook als het na 5 seconden nog niet klaar is. De app start zoals voordien |
| `cypress/e2e/fonts.cy.ts` | 3 nieuwe tests: mislukt, te traag, en geen melding als het laden lukt |

- **Controle:** de tests voor mislukt en te traag falen op de code van voordien en slagen nu, op web. De melding op Android is **nog te testen op toestel**.
- **Niet opgelost:** punt 6 (T3). De nieuwe tests negeren die onafgehandelde fout van het icoon bewust.

### Opgelost na de code review (N13)

- **Datum:** 23 december 2026
- **Probleem:** met het toetsenbord open sloot de eerste tik op Android alleen het toetsenbord.

| Bestand | Wijziging |
| --- | --- |
| `src/components/primitives/Screen.tsx` | `keyboardShouldPersistTaps="handled"`: een knop of keuze werkt meteen, een tik ernaast sluit het toetsenbord. Geldt voor elk scherm dat scrolt |
| `tests/screen.test.mjs` | Nieuw: 2 tests met een nagebootste React Native |

- **Controle:** de test op de instelling faalt zonder de oplossing en slaagt nu. Hij bewijst niet hoe het toetsenbord zich gedraagt.
- **Nog te testen op toestel:** typ "Duvel" op Toevoegen en tik één keer op het resultaat. Doe hetzelfde met "Inloggen", "Join" en "Opslaan" op Profiel.

**Controle van punt 1, punt 2, N12 en N13 samen:** `npx tsc --noEmit` geeft alleen de 21 bekende TS2307-fouten, 46 van 46 unit tests en 84 van 84 Cypress-tests zijn geslaagd op een verse webbuild. `npx expo export` lukt voor web en Android. Geen database-, pakket- of native wijziging, dus hiervoor is geen nieuwe build nodig.

## Story_003 en Story_004: foto bij een rating (taak 3)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn. De Cypress-tests met de echte Supabase slaagden die dag ook
- **Database:** Loïc voerde `supabase/migrations/002_photo_privacy.sql` uit. Een controlequery op de regels, de bucket en RLS gaf 8 keer `ok` (gemeld door Loïc). De test met drie accounts moet nog

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `supabase/migrations/002_photo_privacy.sql` | Drie leesregels vervangen `photos_select_authenticated` | 003: AC3, AC4, BR-08, BR-09 |
| `src/services/photoService.ts` | Nieuw: kiezen, maken, toestemming, verkleinen, uploaden, opruimen en signed URLs (verhuisd uit `homeService.ts`) | 003 en 004 |
| `src/services/ratingService.ts` | `addRating` uploadt eerst en ruimt de foto op als de rating mislukt. `getMyRatings` geeft de link naar de foto mee | 003: AC1, AC8, AC9 |
| `src/services/authService.ts`, `homeService.ts` | `getCurrentUserId` verhuisd naar `authService`, zodat drie services dezelfde functie gebruiken | Geen dubbele code |
| `src/components/PhotoField.tsx`, `app/(app)/toevoegen.tsx` | Nieuw fotoblok tussen de score en de review | 003: AC2, AC6, AC7. 004: AC1 tot AC5 |
| `src/components/RatingCard.tsx`, `FeedCard.tsx`, `src/hooks/usePhotoFallback.ts` | Foto in Mijn ratings. Laadt een foto niet, dan toont de kaart zich zonder foto | 003: AC1, AC10 |
| `src/components/PhotoBox.tsx`, `primitives/Text.tsx` | Optioneel: label, `onError` en `testID`, en `announce` om meldingen te laten voorlezen | Design |
| `src/types/Photo.ts`, `Rating.ts` | Nieuwe types | 003 en 004 |
| `cypress/e2e/photo.cy.ts`, `tests/photo-service.test.mjs` | Nieuw: 8 tests op web en 11 tests van de services zoals op Android | 003 en 004 |

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| 003 AC3, AC4 en de andere leesregels | `001` en `002` (twee keer) in een lokale Postgres (PGlite) met nagebootste `auth` en `storage`: eigenaar, groepsgenoot, buitenstaander en niet ingelogd, met vreemde paden in een eigen rating en avatar | Geslaagd. Zonder 002 zag de buitenstaander alles. **Nog te testen in Supabase** |
| 003 AC1, AC2, AC7 tot AC10 | `photo.cy.ts` met een nagebootste Supabase | Geslaagd |
| 003 AC5 geen gps | Op web: een JPEG van 2000 breed met een Exif-blok wordt een JPEG van 1280 breed zonder dat blok | Geslaagd op web, **nog te testen op toestel** |
| 003 AC6, 004 AC1, AC3, AC4 | `photo-service.test.mjs` met een nagebootste camera. De kaart met uitleg zelf is niet automatisch getest | Service geslaagd, **nog te testen op toestel** |
| 004 AC2 vervangen | Alleen in de code nagekeken | **Nog te testen op toestel** |
| 004 AC5 web | `photo.cy.ts` | Geslaagd |
| DoD-1 | `safe-area.cy.ts`, `fonts.cy.ts` en `login.cy.ts` | 9 van 9, 2 van 2 en 3 van 3 geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export` voor web en Android | Alleen de 21 bekende TS2307-fouten, exports geslaagd |

`rate-beer.cy.ts` en `join-group.cy.ts` zijn niet uitgevoerd, want die wijzigen de echte database. De test van de SQL staat niet in de repo, want die vraagt een extra pakket.

### Opgelost na de code review (B1)

- **Datum:** 23 december 2026
- **Probleem:** wie tijdens de upload op "Verwijder foto" of "Sluiten" tikte, postte de rating en de foto toch (Story_003 AC2).
- **Oplossing:** "Verwijder foto", "Maak foto", "Kies uit galerij" en "Sluiten" zijn uitgeschakeld zolang de rating gepost wordt. Daarna werken ze weer, ook na een fout.

| Bestand | Wijziging |
| --- | --- |
| `src/components/StyledButton.tsx` | Optionele `disabled`, zoals in `design.md`. Story_009 kan die hergebruiken |
| `src/components/BackButton.tsx`, `ScreenHeader.tsx` | `disabled` en `buttonDisabled`, voor "Sluiten" |
| `src/components/PhotoField.tsx`, `app/(app)/toevoegen.tsx` | Geven `isSaving` door aan de knoppen |
| `cypress/e2e/photo.cy.ts` | 2 tests met een upload van 3 seconden: een die lukt en een die mislukt |

| Controle | Resultaat |
| --- | --- |
| De 2 nieuwe tests op de code van voor de fix | Falen allebei |
| `photo.cy.ts`, `safe-area.cy.ts` en `fonts.cy.ts` op een verse webbuild | 10 van 10, 9 van 9 en 2 van 2 geslaagd |
| `node --test tests/photo-service.test.mjs` | 11 van 11 geslaagd |
| `npx tsc --noEmit`, `npx expo export -p web` | Alleen de 21 bekende TS2307-fouten, export geslaagd |

- **Niet uitgevoerd:** `login.cy.ts`, `rate-beer.cy.ts` en `join-group.cy.ts`, want die gebruiken de echte database.
- **Nog te testen op toestel:** post met een foto op een trage verbinding. De vier knoppen zijn gedimd en reageren niet.
- **Niet gewijzigd:** bier, score, review, café en groepen blijven aanpasbaar tijdens het posten. Zo'n late wijziging telt niet mee. Via de tabbalk of de Android-terugknop kan je het scherm nog verlaten, en dan gaat het posten door.

### Testplan met drie accounts

Voer eerst de SQL uit. **Eigenaar** en **groepsgenoot** zitten samen in groep A, de **buitenstaander** niet.

| # | Wie | Doe dit | Verwacht |
| --- | --- | --- | --- |
| 1 | Eigenaar | Post een rating met foto, gedeeld met A | Foto in Mijn ratings en op Home |
| 2 | Groepsgenoot | Open Home | Ziet de rating met foto |
| 3 | Buitenstaander | Open Home | Ziet de rating en de foto niet |
| 4 | Buitenstaander | Zet het pad van die foto in een eigen rating (Table Editor, kolom `photo_url`) en open Mijn ratings | Eigen rating zonder foto |
| 5 | Eigenaar | Post een rating met foto, zonder groep | Alleen de eigenaar ziet ze |
| 6 | Groepsgenoot | Verlaat groep A (verwijder de rij in `group_members`) en open Home opnieuw | Rating en foto zijn weg. Een oude link werkt nog hoogstens 1 uur |
| 7 | Eigenaar | Post een rating zonder foto | Werkt zoals voorheen |
| 8 | Eigenaar | Download de foto uit de bucket en bekijk de eigenschappen | JPEG, hoogstens 1280 breed, geen gps |

Op de gsm ook:

1. Maak een foto staand en liggend: het voorbeeld en de geposte foto staan recht.
2. Vervang een galerijfoto door een camerafoto: er is één foto.
3. Sluit de camera en de galerij zonder foto: niets verandert en er is geen melding.
4. Weiger de camera één keer: uitleg, en posten zonder foto lukt. Weiger nog eens: de knop "Open instellingen" verschijnt en werkt.
5. Post met een foto in vliegtuigmodus: een melding, en het formulier blijft ingevuld.

### Afwijkingen en aandachtspunten

- **Geen toestemming voor de galerij.** De fotokiezer van Android en de browser geven alleen de gekozen foto door. De tekst "Geen toegang tot je foto's" uit `design.md` komt dus nooit voor en is niet gebouwd.
- **Op web verkleint een canvas de foto.** `expo-image-manipulator` 13 negeert daar het formaat en de kwaliteit en geeft altijd een PNG. Op Android gebruikt de app het pakket wel.
- **Drie leesregels in plaats van één.** Samen doen ze hetzelfde als één regel met "of", maar ze zijn apart te lezen.
- **Volgorde:** zoals in `architecture.md` gaat de foto ook vóór een nieuw bier of café. Mislukt dat, dan verdwijnt de foto weer.
- **Android kan de app afsluiten terwijl de camera open is**, bij weinig geheugen. Het formulier en de foto zijn dan weg. Niet opgelost.
- **Android 9 of ouder** vraagt voor de camera ook toegang tot opslag. Weigert de gebruiker alleen die, dan staat er "Deze foto kon niet geopend worden".
- **Review N3 (toestemmingen):** `READ_EXTERNAL_STORAGE` is niet nodig voor de galerij. `WRITE_EXTERNAL_STORAGE` is nodig voor de camera op Android 9 of ouder. `app.json` is niet gewijzigd: Loïc beslist of ze geblokkeerd worden.
- **"Foto toegevoegd" en "Foto verwijderd"** worden alleen op Android voorgelezen. react-native-web ondersteunt dat niet.

### Technische aannames

- Verkleinen gebeurt bij het posten, zoals in `architecture.md`. Een onleesbaar bestand valt al op bij het voorbeeld.
- Een foto die smaller is dan 1280 px wordt niet vergroot.

## Story_005: locatie bij een foto (taak 4)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn. De Cypress-tests met de echte Supabase slaagden die dag ook
- **Database:** `supabase/migrations/003_rating_location.sql` is uitgevoerd door Loïc. Zonder 003 laden Home en Mijn ratings niet en mislukt posten

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `supabase/migrations/003_rating_location.sql` | Drie optionele kolommen en vijf checks, herhaalbaar | AC8, AC9, BR-14 |
| `src/services/locationService.ts` | Nieuw: toestemming, één keer ophalen, plaatsnaam en kaart openen | AC1, AC2, AC5 tot AC7, BR-13 |
| `src/types/Location.ts`, `Rating.ts` | Nieuwe types, en een optionele `location` bij `Rating` en `NewRatingInput` | AC2, AC9 |
| `src/services/rowParsers.ts`, `ratingService.ts` | Lezen en bewaren de locatie. Zonder foto gaat er geen locatie mee | AC3, AC4, AC9, BR-14 |
| `src/components/LocationField.tsx`, `PhotoField.tsx`, `app/(app)/toevoegen.tsx` | Locatieblok tussen het voorbeeld en "Verwijder foto" | AC1 tot AC5 |
| `src/components/LocationRow.tsx`, `FeedCard.tsx`, `RatingCard.tsx`, `app/(app)/index.tsx`, `mijn-ratings.tsx` | Plaatsnaam en "Open in kaart" | AC6, AC7, AC9 |
| `tests/location-service.test.mjs`, `cypress/e2e/location.cy.ts` | Nieuw: 10 tests van de services en 8 tests op web | Alle |

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1 tot AC5, K1 | `location.cy.ts` met een nagebootste browserlocatie en Supabase | Geslaagd op web, **nog te testen op toestel** |
| AC5 zoals op Android: weigeren, gps uit, time-out | `location-service.test.mjs` met een nagebootste `expo-location` | Geslaagd, **nog te testen op toestel** |
| AC6, AC7, AC9 | Beide tests. De kaart zelf is niet geopend | Geslaagd, **nog te testen op toestel** |
| AC8, BR-16 | `001` en `003` (twee keer) in een lokale Postgres (PGlite): 13 geldige en ongeldige ratings, en lezen als eigenaar, groepsgenoot en buitenstaander | Geslaagd, **nog te testen in Supabase** |
| DoD-1 | `photo.cy.ts`, `safe-area.cy.ts`, `fonts.cy.ts` en `photo-service.test.mjs` | 12 van 12, 9 van 9, 2 van 2 en 11 van 11 geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export` voor web en Android | Alleen de 21 bekende TS2307-fouten, exports geslaagd |

- **Niet uitgevoerd:** `login.cy.ts`, `rate-beer.cy.ts`, `join-group.cy.ts` en `photo-privacy.cy.ts`, want die gebruiken de echte database.
- De test van de SQL staat niet in de repo, want die vraagt een extra pakket.

### Zelf testen op de gsm

| # | Doe dit | Verwacht |
| --- | --- | --- |
| 1 | Kies een foto, zonder dat locatie al toegestaan is | "Je groep ziet waar je bent." Android vraagt pas iets na "Locatie toevoegen" |
| 2 | Sta locatie toe en post, gedeeld met een groep | De plaatsnaam staat in het formulier, op Home en in Mijn ratings. "Open in kaart" toont de juiste plek, ook bij een groepsgenoot |
| 3 | Maak een foto met de camera, nu locatie toegestaan is | De app haalt de locatie meteen op |
| 4 | Verwijder de locatie en post | Rating met foto, zonder locatie |
| 5 | Weiger de locatie | Een melding, en posten lukt |
| 6 | Zet gps uit en kies een foto | Een melding binnen ongeveer 10 seconden, geen venster van Google, en posten lukt |
| 7 | Sta alleen "Bij benadering" toe | De app vindt een plek, maar minder precies |
| 8 | Bekijk oude ratings | Zoals voorheen |

### Afwijkingen en aandachtspunten

- **Uitleg met een knop.** De taak zegt dat de app de locatie ophaalt zodra er een foto is. Zonder toestemming staat er eerst uitleg met "Locatie toevoegen" (keuze K2 in `design.md`). Is er al toestemming, dan start het ophalen vanzelf.
- **Twee extra checks in de database**, volgens ADR003: geen locatie zonder foto, en geen plaatsnaam zonder coördinaten.
- **Op web is er nooit een plaatsnaam.** `expo-location` heeft daar geen plaatsnaamdienst. In de lijst staat dan "Locatie", met de kaartknop.
- **De plaatsnaam is de stad of gemeente**, bijvoorbeeld "Leuven", niet de straat. De kaart toont wel de exacte plek. Beslist door Loïc op 23 december 2026.
- **"Open in kaart" gebruikt een link naar Google Maps.** Android opent die in de kaartapp of in de browser.
- **Komt de locatie binnen terwijl de rating gepost wordt**, dan toont het formulier ze even, maar ze gaat niet mee (K1).

### Technische aannames

- De app wacht hoogstens 10 seconden op de plek en 5 seconden op de plaatsnaam. In de browser telt de tijd om toestemming te geven niet mee.
- Op web vraagt de app een verse plek. `expo-location` gebruikt anders een oude uit de cache.

### Opgelost na de code review (N12)

- **Datum:** 23 december 2026
- **Probleem:** vinkte je tijdens het posten een groep uit, dan kreeg die toch de rating, de foto en de locatie.

| Bestand | Wijziging |
| --- | --- |
| `src/components/ChoiceChip.tsx` | Optioneel `disabled`: gedimd, negeert tikken, en de schermlezer leest "uitgeschakeld" voor |
| `app/(app)/toevoegen.tsx` | De groepen staan vast zolang de rating gepost wordt |
| `cypress/e2e/location.cy.ts` | Nieuwe test met een trage upload |

- **Controle:** de nieuwe test faalt op de code van voordien en slaagt nu.
- **Niet opgelost:** bier, score, review en café blijven aanpasbaar tijdens het posten. Zo'n late wijziging gaat verloren, maar er wordt niets extra gedeeld. De review vroeg minstens de groepen.

## Story_006: groep joinen met een QR-code (taak 5)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn. De Cypress-tests met de echte Supabase slaagden die dag ook
- **Database:** geen wijziging
- **Pakketten:** geen nieuwe

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `src/services/groupService.ts` | `toGroupQrText` en `parseGroupQrText`, losse functies. Nieuwe tekst bij een onbekende code (K3) | AC1, AC5, AC6, BR-19 |
| `src/services/cameraService.ts`, `src/types/Camera.ts` | Nieuw: cameratoestemming, en of scannen bestaat op dit platform | AC8, BR-22 |
| `src/components/GroupQrCode.tsx`, `app/(app)/groepen/[id].tsx` | QR-code in de kaart met de code | AC1, BR-18 |
| `app/(app)/groepen/scan.tsx` | Nieuw scanscherm met bevestiging. Op web ga je naar Groepen | AC2, AC4 tot AC9 |
| `app/(app)/groepen/index.tsx` | Knop "Scan QR-code", alleen op Android | BR-21, BR-22 |
| `src/hooks/useJoinResult.tsx`, `app/(app)/groepen/_layout.tsx` | Geeft het resultaat van de scan door aan Groepen, dat de melding toont | AC3 |
| `tests/group-qr.test.mjs`, `cypress/e2e/group-qr.cy.ts` | Nieuw: 6 tests van de services en 3 tests op web | Alle |

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1 | `group-qr.cy.ts`, en een schermafbeelding uitgelezen met een QR-lezer (`jsqr`): `BIERAPP:ABC234` | Geslaagd op web, **nog te testen op toestel** |
| AC5, BR-19 | `group-qr.test.mjs`: 15 teksten die geweigerd moeten worden | Geslaagd |
| AC2 tot AC9, het scanscherm | Tijdelijke Cypress-test van 11 scenario's in de browser, met een nagebootste camera en Supabase | Geslaagd, **nog te testen op toestel** |
| DoD-1 | `safe-area`, `photo`, `location` en `fonts` in Cypress, en de andere unit tests | Geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export` voor web en Android | Alleen de bekende TS2307-fouten, exports geslaagd |

- **De tijdelijke test staat niet in de repo.** Hij had een aangepaste Metro-configuratie nodig, want op web bestaat het scanscherm niet.
- **Niet uitgevoerd:** `join-group.cy.ts`, `login.cy.ts`, `rate-beer.cy.ts` en de twee privacytests, want die gebruiken de echte database.

### Zelf testen op de gsm

| # | Doe dit | Verwacht |
| --- | --- | --- |
| 1 | **Geldige code.** Open een groep op je laptop. Scan met je gsm, ingelogd met een ander account, en hou de camera op de code | Eén keer "Code herkend" met de juiste code. Pas na "Join groep" ben je lid, met de melding "Je bent lid van ..." |
| 2 | **Annuleren.** Scan opnieuw met een account dat nog geen lid is en tik op "Annuleren" | Terug op Groepen, geen lid |
| 3 | **Onbekende code.** Maak een QR-code met de tekst `BIERAPP:XXXXXX`, scan ze en bevestig | "Joinen mislukt" en "Deze code bestaat niet. Controleer de code en probeer opnieuw." |
| 4 | **Andere QR-code.** Scan de QR-code van een website | "Geen QR-code van Bierapp", zonder poging om te joinen |
| 5 | **Al lid.** Scan de code van een groep waar je al in zit en bevestig | "Je bent al lid van ...", de groep staat er niet dubbel |
| 6 | **Camera geweigerd.** Trek de cameratoestemming in, open de scanner en weiger | Uitleg, "Code intypen" werkt. Na twee keer weigeren verdwijnt "Camera toestaan" en verwijst de uitleg naar de instellingen |
| 7 | **Camera uit.** Open de scanner en ga naar een andere tab, of zet de app op de achtergrond | Het groene cameralampje van Android (vanaf versie 12) gaat uit |
| 8 | **Schermlezer.** Zet TalkBack aan en scan een code | Het resultaat wordt vanzelf voorgelezen, de code teken per teken |

### Afwijkingen en aandachtspunten

- **"Vul de code in"** uit de taak is uitgewerkt zoals in `design.md`: de code staat op het bevestigingsscherm, niet in het invoerveld op Groepen.
- **Een extra component en hook** die niet in `design.md` staan: `GroupQrCode` en `useJoinResult`. Het resultaat doorgeven via de parameters van expo-router werkte niet.
- **De bevestiging toont de code, niet de groepsnaam.** Zo staat het in het ontwerp.
- **Een foto van de QR-code** geeft evenveel toegang als de code zelf (ADR004).

### Technische aannames

- Wissel je van tab tijdens het joinen, dan gaat het joinen door. De melding komt als je terug op Groepen bent.
- Op Android zet expo-camera de camera zelf uit op de achtergrond. Bij een andere tab verwijdert het scherm het camerabeeld, want de optie `active` werkt alleen op iOS.

## Story_007: melding zonder internet (taak 6a)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database:** geen wijziging
- **Pakketten:** geen nieuwe, `expo-network` stond er al

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `src/services/networkService.ts` | Nieuw: zegt of het toestel offline is. Onbekend telt niet als offline | AC1, AC3 |
| `src/hooks/useNetwork.tsx` | Nieuw: volgt de verbinding op één plaats, met `useNetworkState` | AC1 tot AC3 |
| `src/hooks/useLoadOnFocus.ts` | Nieuw: laadt als een scherm in beeld komt, en één keer als de verbinding terug is | AC2, BR-26 |
| `src/components/OfflineBanner.tsx`, `app/_layout.tsx` | De balk boven elk scherm, onder de statusbalk | AC1, AC7 |
| `app/(app)/index.tsx`, `mijn-ratings.tsx`, `groepen/index.tsx` | Gebruiken `useLoadOnFocus` | AC2 |
| `src/services/ratingService.ts` | Een duidelijke fout als posten zonder internet mislukt | AC4 |
| `app/(app)/toevoegen.tsx` | Gebruikt `useLoadOnFocus`. De groepen blijven staan als het laden ervan mislukt. Vroeger verdwenen ze, en dan werd de rating later met niemand gedeeld | AC4 |
| `cypress/e2e/offline.cy.ts`, `safe-area.cy.ts`, `tests/photo-service.test.mjs`, `tests/location-service.test.mjs` | Nieuwe en aangepaste tests | Alle |

`public/sw.js` is niet gewijzigd: de PWA opent al offline en Supabase gaat er niet door.

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1 tot AC7 | `offline.cy.ts`, 9 tests in de browser met een nagebootste status en Supabase | Geslaagd op web, **nog te testen op toestel** |
| AC1, met notch | `safe-area.cy.ts` en een schermafbeelding | Geslaagd op web |
| AC4 tot AC6, posten | 4 nieuwe tests in `photo-service.test.mjs` | Geslaagd |
| AC7 | Alleen `role="alert"` en `aria-live` nagekeken | **TalkBack nog te testen** |
| DoD-1 | `photo`, `location`, `group-qr` en `fonts` in Cypress, en alle 38 unit tests | Geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export` voor web en Android | Alleen de bekende TS2307-fouten, exports geslaagd |

- **Niet uitgevoerd:** `join-group.cy.ts`, `login.cy.ts`, `rate-beer.cy.ts` en de twee privacytests, want die gebruiken de echte database.
- **Niet geprobeerd:** "Offline" in de Chrome DevTools en vliegtuigmodus. De tests bootsen de status na.

### Zelf testen

**In Chrome:** voer `npx expo export -p web` en `npx expo serve` uit, open de app en log in. Kies in de DevTools (F12) bij Network "Offline" in plaats van "No throttling".

**Op de gsm:** gebruik de preview-build. Een development build haalt de code van je computer. Zet voor "offline" vliegtuigmodus aan en controleer dat ook wifi uit is.

| # | Doe dit | Verwacht |
| --- | --- | --- |
| 1 | Start de app met internet | Geen balk, ook niet even |
| 2 | Ga offline en open elke tab | De balk staat onder de statusbalk, de oude inhoud blijft en alles is bruikbaar |
| 3 | Ga op Home weer online. Herhaal op Mijn ratings en Groepen | De balk verdwijnt binnen enkele seconden en het scherm laadt één keer opnieuw |
| 4 | Vul een rating in met foto en locatie, ga offline en post | "Geen internet. Je rating is niet gepost, maar alles staat er nog. ..." en alles staat er nog |
| 5 | Ga online, wacht even en kijk in Mijn ratings. Post daarna opnieuw | Eerst is er niets gepost, daarna precies één rating |
| 6 | Log uit en ga offline | De balk staat op het loginscherm |
| 7 | **Alleen gsm.** Wissel van wifi naar mobiele data | De balk blijft niet hangen |
| 8 | **Alleen gsm.** Zet TalkBack aan en ga offline | De balk wordt vanzelf voorgelezen |

### Afwijkingen en aandachtspunten

- **Extra controle naast `useNetworkState`.** Op Android leest `expo-network` de status tijdens een melding, en die kan dan verouderd zijn. De app kijkt daarom 2 seconden later nog eens, en zolang ze offline is om de 2 seconden.
- **Verbonden zonder echt internet**, bijvoorbeeld wifi met een loginpagina, geeft geen balk: `expo-network` ziet alleen of er een netwerk is. Posten geeft dan de gewone fout.
- **Toevoegen laadt de groepen ook opnieuw bij verbinding.** De story noemt alleen Home, Mijn ratings en Groepen. Anders werd een rating met niemand gedeeld als je Toevoegen voor het eerst zonder internet opende. Beslist door Loïc op 23 december 2026.
- **Posten met een verlopen login** kan zonder internet langer duren voor de fout komt, want Supabase probeert eerst de login te vernieuwen.

### Opgelost na de Tussencontrole (punt 1)

- **Datum:** 23 december 2026
- **Probleem:** Toevoegen zei "Je zit nog in geen groep" zolang de groepen niet geladen waren, ook na een fout. Een rating werd dan met niemand gedeeld, en dat is achteraf niet te herstellen.

| Bestand | Wijziging |
| --- | --- |
| `app/(app)/toevoegen.tsx` | Tijdens het laden staat er "Je groepen laden…". Na een fout staan er de melding en "Opnieuw proberen". "Geen groep" komt alleen als dat zeker is. Posten kan pas als de groepen geladen zijn, anders komt er een melding en blijft alles staan |
| `cypress/e2e/offline.cy.ts` | 2 nieuwe tests: een fout van de server en traag laden. De test "voor het eerst geopend zonder internet" verwachtte de foute tekst en controleert nu dat die er niet staat |

- **Controle:** de 2 nieuwe tests en de aangepaste test falen op de code van voordien en slagen nu.
- **Aanname, Loïc beslist:** posten is geblokkeerd zolang de groepen niet geladen zijn. Dat stond niet in het voorstel, maar is de veiligste keuze. Wie de groepen niet geladen krijgt, kan dus ook niet alleen voor zichzelf posten.
- **Onveranderd:** staan er al groepen en mislukt het herladen, dan blijven die staan zonder melding (AC4).

### Opgelost na de Hercontrole (punt 12)

- **Datum:** 23 december 2026
- **Probleem:** "Je zit nog in geen groep" bleef staan van een vorige keer. Werd je intussen lid van een groep en mislukte het herladen, dan werd je rating met niemand gedeeld.

| Bestand | Wijziging |
| --- | --- |
| `app/(app)/toevoegen.tsx` | Een lege lijst telt bij elke laadpoging weer als niet geladen. Mislukt de poging, dan komen de fout en "Opnieuw proberen", en kan je niet posten. Alleen het antwoord van de laatste poging telt |
| `cypress/e2e/offline.cy.ts` | 3 nieuwe tests: herladen mislukt zonder groep, een laat antwoord van een vorige poging, en behoud van groepen en keuze (AC4) |

- **Controle:** de eerste twee tests falen op de code van voordien en slagen nu. De derde bewaakt gedrag dat al goed was. De 8 Cypress-bestanden die Toevoegen openen (63 tests) en de 46 unit tests slagen op web. **Nog te testen op toestel.**
- **Merkbaar:** wie in geen groep zit, ziet bij elk bezoek even "Je groepen laden…" en kan dan nog niet posten. Mislukt het laden, dan kan posten pas na een geslaagde poging.
- **Aanname:** ook tijdens het herladen blokkeert posten, want dan weet de app het nog niet zeker.
- **Niet opgelost:** staan er al groepen en mislukt het herladen, dan ontbreekt een nieuwe groep zonder melding (AC4). Punt 13 is ook niet aangepast.

## Story_008: gebruikersnaam aanpassen (taak 6b)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn. De Cypress-tests met de echte Supabase slaagden die dag ook
- **Database:** geen wijziging, `profiles_update_self` bestaat al
- **Pakketten:** geen nieuwe

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `src/services/authService.ts` | `updateUsername`, en één lengtecontrole voor registreren en wijzigen | AC1, AC3, AC4, AC6, BR-27 |
| `src/state/useAuthStore.ts` | `updateUsername` zet de nieuwe naam in de store | AC1 |
| `app/(app)/profiel.tsx` | Knop "Wijzig", kaart met het veld, en de melding na het opslaan | AC1, AC3 tot AC5 |
| `src/components/StyledButton.tsx` | Optioneel `accessibilityLabel` | Design |
| `src/components/primitives/InputField.tsx` | Een fout onder een veld wordt voorgelezen. Geldt voor elk veld in de app | Design |
| `tests/username.test.mjs`, `cypress/e2e/username.cy.ts` | Nieuw: 6 unit tests en 5 tests in de browser | Alle |

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1, AC3, AC4, AC5 | `username.cy.ts` en `username.test.mjs`, met een nagebootste Supabase | Geslaagd, **nog te testen met de echte Supabase** |
| AC2 | Niet getest. Groepen en Home halen de namen telkens uit `profiles` | **Nog te testen met twee accounts** |
| AC6 | Alleen nagekeken dat de app het eigen id gebruikt | **De RLS-regel zelf is nog te testen** |
| DoD-1 | `safe-area`, `offline`, `photo`, `location` en `group-qr` in Cypress, en alle 44 unit tests | Geslaagd |
| DoD-2 | `npx tsc --noEmit` en `npx expo export -p web` | Alleen de bekende TS2307-fouten, export geslaagd |

- **Niet uitgevoerd:** de Cypress-tests die de echte database gebruiken.

### Zelf testen

| # | Doe dit | Verwacht |
| --- | --- | --- |
| 1 | Wijzig je naam op Profiel en ga naar Home | Melding, en overal de nieuwe naam |
| 2 | Sluit de app af en open ze in vliegtuigmodus (preview-build) | Nog altijd de nieuwe naam |
| 3 | Bekijk een gedeelde groep met een ander account | De nieuwe naam bij de leden |
| 4 | Wijzig alleen de hoofdletters van je naam | Lukt |
| 5 | Kies de naam van je andere account, met andere hoofdletters | "Deze gebruikersnaam is al in gebruik." |
| 6 | Probeer 2 tekens, 31 tekens en alleen spaties | Melding over de lengte |
| 7 | Typ een naam en tik op "Annuleren" | De oude naam blijft |

### Afwijkingen en aandachtspunten

- **De naam komt ook in de metadata van Supabase Auth**, na `profiles`. De app gebruikt die metadata als ze zonder internet start. Anders stond daar na een herstart de oude naam. Mislukt alleen dat deel, dan komt er geen fout.
- **Een emoji telt nu als één teken**, ook bij registreren. Zo telt de database ook. Vroeger kreeg je bij twee emoji's ten onrechte "al in gebruik".

## Story_009 en Story_010: account verwijderen en privacyverklaring (taak 6c)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn. De Cypress-tests met de echte Supabase slaagden die dag ook
- **Database:** `supabase/migrations/004_delete_account.sql`, uitgevoerd door Loïc. `005_delete_account_lock.sql` is uitgevoerd door Loïc op 29 december 2026 (review N26, zie onderaan)
- **Pakketten:** geen nieuwe

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `supabase/migrations/004_delete_account.sql` | Functie `delete_own_account()`: groepen overdragen, daarna de login verwijderen | 009: AC4 tot AC6, AC9, AC10 |
| `src/services/accountService.ts` | Nieuw: de vaste volgorde foto's, account, sessie | 009: AC3, AC7, AC8 |
| `src/services/photoService.ts` | `deleteAllMyPhotos`, per 100 tot de map leeg is | 009: AC4, AC7 |
| `src/services/authService.ts`, `supabaseClient.ts`, `useAuthStore.ts` | Sessie altijd wissen, ook als Supabase het uitloggen weigert | 009: AC3, BR-02 |
| `src/components/DeleteAccountConfirm.tsx`, `app/(app)/profiel.tsx` | Rode knop, uitleg en VERWIJDER typen | 009: AC1, AC2 |
| `app/privacy.tsx`, `app/login.tsx`, `app/(app)/profiel.tsx` | De verklaring, met links op registreren en Profiel | 010: alle |
| `BulletList.tsx`, `useScreenReaderFocus.ts`, `StyledButton.tsx`, `primitives/Text.tsx` | Lijst, focus voor de schermlezer, variant `danger`, rol van een kop | Design |
| `tests/account.test.mjs`, `cypress/e2e/account.cy.ts` | Nieuw: unit tests en tests in de browser | Alle |

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| 009: AC1, AC2, AC3, AC7, AC8 | `account.cy.ts` en `account.test.mjs`, met een nagebootste Supabase | Geslaagd, **nog te testen met de echte Supabase** |
| 009: AC4 | 250 nagebootste foto's in `account.test.mjs`, de cascade in een lokale Postgres | Geslaagd, **idem** |
| 009: AC5, AC6, AC9, AC10 | 001 tot 004 in een lokale Postgres (PGlite), met nagebootste `auth` en `storage`. 004 is twee keer uitgevoerd. Staat niet in de repo | Geslaagd, **idem** |
| 010: AC1 tot AC4, AC6 | `account.cy.ts` | Geslaagd op web, **de Android-terugknop is nog te testen** |
| 010: AC5 | Elke zin vergeleken met de code | Enkele zinnen aangepast, zie hieronder |
| DoD-1 | De andere nagebootste Cypress-tests en alle 57 unit tests | Geslaagd, op één wisselvallige test in `fonts.cy.ts` na |
| DoD-2 | `npx tsc --noEmit` en `npx expo export -p web` | Alleen de bekende TS2307-fouten, export geslaagd |

- **Niet uitgevoerd:** de Cypress-tests met de echte database. Er is geen echt account verwijderd.

### Testplan met een nieuw wegwerpaccount

**Nooit met je eigen, demo- of testaccounts: verwijderen is definitief.** Voer eerst `004_delete_account.sql` uit. Maak het wegwerpaccount W via registreren. Gebruik A en B alleen als leden, en verwijder ze niet.

| # | Doe dit | Verwacht |
| --- | --- | --- |
| 1 | Open de privacyverklaring vanaf registreren en vanaf Profiel. Ga terug met de pijl en met de Android-terugknop | Terug op registreren, en terug op Profiel |
| 2 | W maakt groep "Samen". A joint eerst, daarna B. W maakt ook groep "Alleen" | |
| 3 | W post in "Samen" een rating met foto, locatie, een nieuw bier en een nieuw café. A post er ook een | Beide in de feed |
| 4 | Tik als W op "Account verwijderen", typ `verwijder` en daarna VERWIJDER. Tik op "Annuleren" | De rode knop werkt alleen bij VERWIJDER, en er is niets weg |
| 5 | Zet vliegtuigmodus aan en bevestig | Fout over de foto's, het account bestaat nog |
| 6 | Zet internet aan en bevestig opnieuw | Loginscherm |
| 7 | Sluit de app af, open ze opnieuw en log in als W | Loginscherm, daarna "E-mail of wachtwoord klopt niet." |
| 8 | Bekijk "Samen" als A | De groep, A, B en de rating van A bestaan nog. W en zijn rating zijn weg |
| 9 | Zoek als A het bier en het café van W | Nog te vinden |
| 10 | Kijk in Supabase: Authentication, `groups` en Storage, map `photos/<id van W>` | W is weg, A is maker van "Samen", "Alleen" is weg, de map is leeg |

Noteer het id van W vóór stap 6.

Optioneel, met een tweede wegwerpaccount: zet meer dan 100 bestanden in zijn map via het dashboard van Supabase en verwijder het account. De map moet leeg zijn.

### Afwijkingen en aandachtspunten

- **De regio en het contactadres staan ingevuld**, geen invulvelden. `stories.md` (OQ-01) en `design.md` (OQ-02) zeggen dat jouw beslissing de invulvelden uit de taak vervangt.
- **Enkele zinnen wijken af van `design.md`**, want ze klopten niet helemaal:
  - Wachtwoord: een "onleesbare code" in plaats van "versleuteld".
  - E-mail en ratings: "andere gebruikers zien ze niet" in plaats van "alleen jij", want de beheerder kan ze in Supabase bekijken.
  - Locatie: "per foto één keer", want bij een nieuwe foto haalt de app ze opnieuw op.
  - Kaart: Google Maps in plaats van "je kaartapp". De plaatsnaamdienst werkt alleen op Android.
- **Nieuw bestand `accountService.ts`.** De architectuur noemt `authService` en `photoService`. Een apart bestand voorkomt dat die twee elkaar importeren.
- **Een lege fotolijst telt alleen met een geldige sessie.** Anders zou een verlopen sessie (review N22) lijken op "geen foto's" en bleven foto's achter.
- **Wie de verklaring opent, verliest een half ingevuld formulier** op registreren of Toevoegen. De schermen worden daarna opnieuw opgebouwd (`Slot`).
- **Restrisico:** een foto die op hetzelfde moment nog geüpload wordt, bijvoorbeeld op een ander toestel, kan in Storage achterblijven.
- **Wisselvallige test:** "toont de app ook als geen enkel lettertype laadt" in `fonts.cy.ts` mislukte in 2 van de 4 runs met deze wijziging, en slaagde in 1 run zonder. De fout is een lettertype dat bewust niet laadt en dat de test niet opvangt. De andere lettertypetests doen dat wel (T3). Niet aangepast, want dit valt buiten taak 6c.
- **De focus van de schermlezer** op de titel is alleen op web getest, nog niet met TalkBack.

## Story_011: code opruimen volgens de schoolregels (taak 6d)

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database:** geen wijziging
- **Pakketten:** geen nieuwe

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `app/(app)/details/[id].tsx` | Stuurt door naar Home. Voorbeeldtekst en `console.log` zijn weg | AC1 |
| `primitives/Row.tsx`, `primitives/Stack.tsx` | Getypte opzoektabellen in plaats van `as keyof typeof styles` | AC2 |
| `primitives/Menu.tsx` | Geeft `undefined` terug in plaats van `null`. Labels en rollen | AC2, AC3 |
| `primitives/Checkbox.tsx`, `primitives/Radio.tsx` | Label, rol en stand (aan of uit) | AC3 |
| `primitives/Card.tsx` | Nieuwe optionele prop `accessibilityLabel` | AC3 |
| `ChoiceCard`, `GroupCard`, `HotspotCard`, `ItemCard`, `WeekStats` | Geven een label mee met alle tekst van de kaart of link | AC3 |
| `SegmentedControl.tsx`, `primitives/Tag.tsx` | Ontbrekend label en ontbrekende rol | Regel over klikbare elementen |
| `src/hooks/useAppFonts.ts` | Alleen commentaar: de reden van `null` | AC4 |
| `tests/primitives.test.mjs`, `cypress/e2e/cleanup.cy.ts` | Nieuw: 14 unit tests en 3 tests in de browser | AC1, AC2, AC3, AC6 |

### Wat overblijft in `app/` en `src/`

Gezocht naar `any`, `null`, `never`, `as` en `console`, zonder `import ... as` en `as const`. `any`, `never`, `console.log` en een type-omzetting met `as` komen niet meer voor.

| Plaats | Wat | Reden |
| --- | --- | --- |
| `src/hooks/useAppFonts.ts` | `error !== null` (2 keer) | `useFonts` van Expo geeft `null` als er geen fout is |
| `src/hooks/useAppFonts.ts` | `console.error` (2 keer) | Bewust, uit Story_002: op het scherm zie je niet waarom een lettertype niet laadt. Er staan geen persoonlijke gegevens in |
| `src/hooks/useScreenReaderFocus.ts` | `useRef<Text>(null)` | React verplicht `null` als beginwaarde van een ref |
| `src/services/secureSessionStorage.ts` | Vergelijken met `null` (3 keer) | SecureStore geeft `null` als er niets bewaard is |
| `src/services/secureSessionStorage.ts` | `null` in het type en als antwoord van `getItem` | Supabase verplicht `null` voor "niets gevonden" |
| `src/state/useAuthStore.ts` | `as` (4 keer) | Is een `import ... as` over meerdere regels |

**API-calls buiten `src/services`:** geen. Gezocht naar `supabase`, `fetch`, `axios`, `.rpc`, `.from`, `XMLHttpRequest`, `WebSocket` en webadressen.

### Controle

| Criterium | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| AC1 | `cleanup.cy.ts`, ingelogd en uitgelogd | Geslaagd op web |
| AC2 | `primitives.test.mjs`: elke `gap` en `padding`, `Menu` open en dicht | Geslaagd |
| AC3 | Beide nieuwe tests. Op Home, Mijn ratings, Toevoegen, Groepen en Profiel heeft elke zichtbare knop, link en tab een label | Geslaagd op web, **nog te testen met TalkBack** |
| AC4, AC5 | Zoektocht hierboven | Geslaagd |
| AC6 | Webversie van voor en na de wijziging vergeleken: 8 schermen, foto's van 360 x 720 per pixel, en plaats en stijl van elk element | Geen enkel verschil |
| DoD-1 | Alle 71 unit tests en alle 92 Cypress-tests met een nagebootste Supabase | Geslaagd |
| DoD-2 | `npx tsc --noEmit`, `npx expo export -p web` en `-p android`, `npx storybook build` | Alleen de 21 bekende TS2307-fouten, de rest geslaagd |

- **Niet uitgevoerd:** de 9 Cypress-bestanden die de echte database gebruiken. `Menu` is niet met de hand bediend in Storybook.
- De vergelijking van de schermen was een tijdelijke test en staat niet in de repo.

### Zelf testen op de gsm

1. Zet TalkBack aan en veeg over Home: de hotspot en "Mijn top" hebben een duidelijke naam.
2. Doe hetzelfde op Groepen (naam en aantal leden) en op Toevoegen (bier en café).

### Aandachtspunten

- **`SegmentedControl` en `Tag` staan niet in AC3**, maar wel onder de regel "Alles wat klikbaar is" van de story. Daarom zijn ze mee aangevuld.
- **Het label van een kaart is niet verplicht in het type.** Wie later een klikbare `Card` toevoegt, moet zelf `accessibilityLabel` meegeven.
- **Restanten van de starter die blijven staan**, want ongebruikte onderdelen verwijderen valt buiten de story: `ItemCard.tsx`, `types/Item.ts` en `itemService.ts`. Die service gooit alleen een Engelse fout en wordt nergens gebruikt.

## Opgelost na de volledige test en de code reviews

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database:** `supabase/migrations/005_delete_account_lock.sql`, uitgevoerd door Loïc op 29 december 2026. De app werkt ook zonder, maar dan blijft N26 bestaan
- **Pakketten:** geen nieuwe

### Wat is er gewijzigd

| Punt | Bestand | Wijziging |
| --- | --- | --- |
| 15 | `rowParsers.ts`, `ratingService.ts` | Zoeken gebruikt de echte tekst, met komma's, haakjes en andere leestekens. Voeg je een bier of café toe dat al bestaat, dan vindt de app het bestaande terug |
| 16 | `app/(app)/toevoegen.tsx` | Staat het formulier "Nieuw café" nog open, dan wordt er niet gepost. Er komt een melding en alles blijft staan |
| N22 | `groupService.ts` | `getMyGroups` controleert eerst of er een sessie is, en geeft anders de bestaande fout. Geldt ook voor Home en Groepen |
| N26 | `005_delete_account_lock.sql` | Verwijderingen van accounts wachten op elkaar. 004 is niet aangepast |
| N28 | `DeleteAccountConfirm.tsx` | Spaties voor of achter VERWIJDER tellen niet mee |
| N29 | `accountService.ts`, `design.md` | "Je foto's zijn verwijderd, maar we weten niet zeker of je account weg is. Probeer opnieuw." |
| 22, 23 | `.storybook/main.ts` | Paden van Windows, webbestanden in ontwikkelmodus, en `__DEV__` en `process.env.EXPO_OS` ingevuld |

### Controle

| Punt | Hoe nagekeken | Resultaat |
| --- | --- | --- |
| 15 | Nieuw: `tests/beer-search.test.mjs` (20 tests), met een nagebootste server | Geslaagd. 13 falen op de oude code |
| 15 | Tijdelijke test: 4 zoektermen in de echte database, alleen gelezen | De database aanvaardt ze. Er stond geen bier met een leesteken in om te vinden |
| 16 | Nieuwe test in `regression.cy.ts`, ook met "Annuleren" | Geslaagd, faalt op de oude code |
| N22 | 2 tests in `group-qr.test.mjs` en 2 in `offline.cy.ts`, met een verlopen sessie in de app | Geslaagd. De 2 in de browser falen op de oude code |
| N26 | Tijdelijke test met twee verbindingen in een echte Postgres, 001 tot 005. Staat niet in de repo, want dat vraagt een extra pakket | Met 004 verdwijnt de groep. Met 005 blijft ze in beide volgordes, zonder fout. 005 is twee keer uitgevoerd |
| N28, N29 | `account.cy.ts` en `account.test.mjs` aangepast | Geslaagd, de aangepaste tests in de browser falen op de oude code |
| 22, 23 | Tijdelijke test die elke story opent, in `storybook dev` en in de gebouwde versie | 54 van 54 zonder fout, in beide |
| Alles | `node --test`, `npx tsc --noEmit` (ook voor `cypress/`), `npx expo export -p web` | 93 van 93, alleen de 21 bekende TS2307-fouten, export geslaagd |
| Alles | Volledige Cypress-suite, ook met de echte database | 127 van 128. De ene fout kwam door N29: de tekst is langer, waardoor "Annuleren" op een scherm van 360 x 740 onder de rand valt. Scrollen werkt. De test scrollt nu eerst, en `account.cy.ts` slaagde daarna 2 keer (9 van 9). De hele suite is niet nog eens gedraaid |

### Zelf testen

1. Voer `005_delete_account_lock.sql` uit in Supabase. Gedaan door Loïc op 29 december 2026.
2. Voeg een bier toe met een komma in de naam en post. Zoek het daarna opnieuw: het staat in de lijst.
3. Vul een nieuw café in, tik niet op "Gebruik dit café" en post. Er komt een melding en er is niets gepost.
4. Voer test 55 uit `test-results.md` uit (VERWIJDER kiezen uit de suggesties). Bevestig niet met een echt account.

### Aanvaard door Loïc op 23 december 2026

| Punt | Wat blijft |
| --- | --- |
| N27 | Een foto die tijdens het verwijderen nog geüpload wordt, kan in Storage achterblijven. Ook genoteerd in ADR005 |
| N31 | De privacyverklaring openen wist een half ingevuld formulier |
| Punt 5 (Tussencontrole) | `expo-keep-awake` ontbreekt. Het scherm kan uitgaan tijdens het ontwikkelen, de preview-build mist niets |
| Punt 8 (Tussencontrole), ook N3 | Het manifest vraagt opslagtoestemmingen en `SYSTEM_ALERT_WINDOW` |

### Aandachtspunten

- **De tekst van punt 16 is nieuw en staat niet in `design.md`:** "Je nieuwe café is nog niet toegevoegd. Tik op "Gebruik dit café" of op "Annuleren" en post dan opnieuw." `adf-designer` kan ze aanvullen.
- **Een `*` in een zoekterm betekent voor Supabase "eender wat".** De lijst kan dan te ruim zijn. Bij het toevoegen vergelijkt de app de naam nog eens zelf.
- **Na een verlopen sessie zonder internet** duurt het ongeveer 25 seconden voor de fout bij de groepen komt. Zo lang probeert Supabase de sessie te vernieuwen.

## Opgelost na de laatste code review: N33 tot N36

- **Datum:** 23 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database, pakketten, toestemmingen:** niets gewijzigd

### Wat is er gewijzigd

| Punt | Commit | Bestand | Wijziging |
| --- | --- | --- | --- |
| N33 | `1ba4736` | `app/(app)/toevoegen.tsx` | Staat er tekst in het zoekveld van het café zonder gekozen café, dan wordt er niet gepost. Er komt een melding en alles blijft staan. "Annuleren" bij "Nieuw café" maakt het zoekveld leeg |
| N34 | `728add0` | `photoService.ts` | "Je account bestaat nog." is weg uit de fout bij de foto's |
| N35 | `6fe6b65` | `groupService.ts`, `ratingService.ts` | `getGroup`, `searchBeers` en `searchCafes` controleren eerst of er een sessie is, en geven anders de bestaande fout |
| N36 | `9b08e95` | `app/(app)/toevoegen.tsx` | De meldingen van punt 16 en N33 verdwijnen zodra ze niet meer kloppen: na kiezen, bevestigen, annuleren, het formulier openen of het veld leegmaken. Andere meldingen blijven staan |

### Controle

Elke nieuwe test faalde eerst op de oude code.

| Punt | Test | Resultaat |
| --- | --- | --- |
| N33 | Nieuw in `regression.cy.ts`: kiezen, "Wijzig", leegmaken en alleen spaties. De test van punt 16 kijkt nu ook of het veld leeg is na "Annuleren" | Geslaagd op web |
| N34 | Nieuw in `account.test.mjs`: eerst geen antwoord, daarna geen internet. De verwachte tekst is aangepast in `account.test.mjs` en `account.cy.ts` | Geslaagd |
| N35 | 1 nieuwe test in `beer-search.test.mjs` en 2 in `group-qr.test.mjs`, met een nagebootste Supabase. Niet nagebootst in de browser | Geslaagd |
| N36 | Nieuw in `regression.cy.ts` | Geslaagd op web |
| Alles | `node --test`, `npm run test:unit`, `npx tsc --noEmit` (ook voor `cypress/`) | 97 van 97, 95 van 95, alleen de 21 bekende TS2307-fouten |
| Alles | Volledige Cypress-suite, ook met de echte database | 139 van 139 in 23 bestanden, 1 keer gedraaid |

### Zelf testen

1. Kies een bier en een score, typ "De Kroeg" bij het café, kies niets en post. Er komt een melding en er is niets gepost.
2. Kies het café in de lijst. De melding verdwijnt en posten lukt, met het café erbij.

### Aannames en aandachtspunten

- **De tekst van N33 is nieuw en staat nog niet in `design.md`:** "Je hebt nog geen café gekozen. Kies er een uit de lijst, voeg het toe of maak het zoekveld leeg, en post dan opnieuw."
- **`design.md` bevat nog de oude tekst van N34.** `adf-designer` past die aan.
- **Na "Wijzig" bij een gekozen café** staat de zoektekst er nog. Wie dan zonder café wil posten, maakt het veld eerst leeg.
- **De titel op het groepsdetail blijft "Groep niet gevonden"**, ook als het laden mislukt. Dat was al zo bij een gewone fout. De uitleg eronder klopt nu wel.
- **Het commentaar in `accountService.ts` noemt nog alleen migratie 004** (N37). Dat is code, dus voor `adf-development`. Het viel buiten deze opdracht.
- Punt 13 staat nog open. N36 wist alleen de meldingen over het café.

## Opgelost: "al in gebruik" bij een vrije gebruikersnaam (Story_008, BR-28)

- **Datum:** 28 december 2026
- **Status:** gebouwd, **nog te testen met de echte Supabase**
- **Database:** `006_username_taken.sql`, uitgevoerd in Supabase door Loïc op 28 december 2026. Geen nieuwe pakketten of toestemmingen

### Oorzaak

- `authService.ts` vertaalde elke `unexpected_failure` naar "Deze gebruikersnaam is al in gebruik." Supabase gebruikt die code voor elke interne fout bij het registreren, bijvoorbeeld ook als een bevestigingsmail niet vertrekt. **Bevestigd in de code.**
- **Extra gevonden:** Supabase Auth stuurt deze fout met HTTP-status 500. Bij status 500 geeft `auth-js` 2.118.0 de code niet door. De app toont dan "Er ging iets mis. Controleer je internetverbinding en probeer opnieuw.", ook als de naam echt bezet is. Alleen op de code controleren zou dus niet volstaan.
- **Niet bewezen:** waarom de registratie van `cataline_br` mislukte. Volgens de vorige punten verwacht je bij een 500 een andere melding dan de tester zag. De logs van Supabase Auth kunnen dit uitwijzen.

### Wat is er gewijzigd

| Bestand | Wijziging |
| --- | --- |
| `supabase/migrations/006_username_taken.sql` | Nieuw: `is_username_taken(candidate)` geeft alleen true of false. Zelfde vergelijking als de unieke index (`lower`), vaste `search_path`, ook op te roepen zonder login. De leesregels van `profiles` blijven gelijk |
| `src/services/authService.ts` | `register` controleert de naam alleen na `unexpected_failure` of status 500. Bezet: "Deze gebruikersnaam is al in gebruik." Vrij of controle mislukt: "Registreren is mislukt. Probeer opnieuw." |
| `tests/unit/username.test.ts` | 11 nieuwe tests |
| `cypress/e2e/regression.cy.ts` | 4 nieuwe tests met een antwoord met status 500. De oude test verwachtte de foute melding en is vervangen |
| `README.md` | Migratie 006 staat in de lijst |

### Controle

| Onderdeel | Resultaat |
| --- | --- |
| Naam bezet, naam vrij, controle mislukt: telkens met de code en met status 500 | Geslaagd in Vitest. Met status 500 ook in Cypress |
| Andere fouten, geen verbinding en status 503 | Zelfde melding als vroeger, zonder controle van de naam |
| Migraties 001 (zonder Storage) en 006 op een lokale PostgreSQL (PGlite), 006 twee keer | Geslaagd: hoofdletters tellen niet mee, zonder login 0 profielen zichtbaar. Niet uitgevoerd op Supabase |
| `npm run test:unit`, `node --test` | 106 van 106, 97 van 97 |
| Cypress `regression.cy.ts` en `username.cy.ts`, met een nagebootste Supabase | 28 van 28. De andere Cypress-tests zijn niet uitgevoerd |
| `npx tsc --noEmit` (ook voor `cypress/`) | Alleen de 21 bekende TS2307-fouten |

### Aannames en aandachtspunten

- **Technische aanname:** status 500 bij het registreren telt als `unexpected_failure`, omdat Supabase Auth die code daarvoor gebruikt.
- **Inloggen en uitloggen** gebruikten dezelfde vertaling. Ook daar kon "al in gebruik" verschijnen. Nu volgt daar de bestaande algemene melding.
- **Zonder migratie 006** toont de app bij deze fout altijd "Registreren is mislukt. Probeer opnieuw."
- **Iedereen kan nu vragen of een naam bestaat**, ook met een script. Dat hoort bij deze oplossing. Er komen geen andere gegevens mee.
- **De live PWA op `main`** heeft nog de oude code.
- `architecture.md` noemt migratie 006 nog niet. Dat is voor `adf-architecture`.

## Story_012 en Story_013: akkoord bij het registreren en een juiste privacyverklaring (deel 1)

- **Datum:** 28 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database en pakketten:** geen wijzigingen

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `app/login.tsx` | Verplicht vakje, melding, en de link vlak eronder. Wisselen maakt alles leeg | 012: AC1 tot AC6 |
| `src/state/useRegisterFormStore.ts` | Nieuw: bewaart de velden en het vinkje alleen in het geheugen. Wist ze zodra er iemand ingelogd is | 012: AC4, AC5, BR-43, BR-44 |
| `src/components/primitives/Checkbox.tsx` | Echte maat en stijl, rij van minstens 56 hoog, `testID` | 012: AC6 |
| `app/privacy.tsx` | Nagekeken tekst en versiedatum | 013: AC1 tot AC4 |
| `consent.cy.ts`, `registerForm.test.ts` | Nieuw: 9 en 5 tests | Beide |
| `primitives.test.mjs` | 1 nieuwe test voor `Checkbox`, en een nagebootst icoon | 012: AC6 |
| `regression.cy.ts`, `register-database.cy.ts` | Vinken nu het vakje aan. Verder niets gewijzigd | BR-41 |

### Privacytekst vergeleken met de code (Story_013, AC1)

| Onderwerp | Bron | Resultaat |
| --- | --- | --- |
| Akkoord | `login.tsx`, `profiles.created_at` | Nieuw: de aanmaakdatum geldt als datum van akkoord |
| Foto's | `photoService.ts`, 002 | Klopte. Nieuw: het toestel of de browser kan kopieën tijdelijk bewaren. De app ruimt die niet op |
| Locatie | `locationService.ts`, `toevoegen.tsx`, 003 | Nieuw: coördinaten en soms een plaatsnaam, en vanzelf ophalen als toegang al gegeven is. Ook groepsleden kunnen de plek in Google Maps openen |
| Bieren en cafés | 001 (`created_by`, `beers_select_all`, `cafes_select_all`) | Ontbrak: elke gebruiker kan ze vinden, en de database bewaart wie ze toevoegde |
| Groepen | `groupService.ts`, `MemberRow.tsx`, 001 | Nieuw: leden zien sinds wanneer je lid bent en wie de maker is |
| QR-code | `toGroupQrText` | Ontbrak: alleen de groepscode, die niet vervalt |
| Offline | `public/sw.js`, `supabaseClient.ts` | Ontbrak: de webversie bewaart alleen bestanden van de app zelf. Aanvragen naar Supabase slaat ze over |
| Login op het toestel | `secureSessionStorage.ts`, `supabaseClient.ts` | Nieuw: versleuteld op Android, in de browser op web |
| Naam wijzigen | `updateUsername`, 006 | Ontbrak. Ook nieuw: iedereen kan nagaan of een naam bezet is |
| Account verwijderen | `accountService.ts`, 004, 005 | Klopte. Nieuw: wat er met je groepen gebeurt |
| Technische gegevens (N30) | Zie hieronder | Nieuw, met "kunnen" |

**Bronnen voor N30**, geraadpleegd op 28 december 2026:

- [Supabase, Auth Audit Logs](https://supabase.com/docs/guides/auth/audit-logs): het logboek heeft velden voor IP-adres en `user_agent`, en `auth.sessions` heeft een kolom `ip`. Bewaren in de database is optioneel.
- [Vercel, Privacy Policy](https://vercel.com/legal/privacy-policy): Vercel verzamelt van bezoekers het IP-adres en gegevens over hun systeem, en kan gegevens in de Verenigde Staten verwerken.
- [Vercel, Runtime Logs](https://vercel.com/docs/logs/runtime): logs tonen de browser en hebben een eigen bewaartermijn per abonnement.

**Niet nagekeken in de projecten zelf:** of `auth.audit_log_entries` gevuld is (OQ-04) en welke logs Vercel voor deze site bewaart. Daarom staat er "kunnen".

### Controle

| Onderdeel | Resultaat |
| --- | --- |
| `npm run test:unit`, `node --test tests/*.test.mjs` | 111 van 111, 98 van 98 |
| `npx tsc --noEmit` (ook voor `cypress/`) | Alleen de 21 bekende TS2307-fouten |
| `npx expo export -p web` | Geslaagd |
| Cypress op die export: `consent`, `regression`, `account`, `safe-area` | 9, 23, 9 en 10, allemaal geslaagd |
| Cypress `register-database.cy.ts`, met de echte Supabase | 1 van 1. Het wegwerpaccount is weer verwijderd |

De andere Cypress-tests zijn niet uitgevoerd.

### Zelf testen op de gsm

1. Vul registreren in, zet het vinkje aan, open de verklaring en ga terug met de Android-terugknop. Alles staat er nog.
2. Luister met TalkBack naar het vakje: naam, "selectievakje" en aan of uit.

### Keuzes en aandachtspunten

- **Inloggen en registreren delen de store.** Ook wie op inloggen iets typte en dan naar registreren gaat, begint leeg. Vroeger bleven e-mail en wachtwoord staan.
- **Een leeg veld gaat voor op het vinkje.** Er is hoogstens één melding.
- **De melding is gewone tekst in de foutkleur.** `ErrorText` met icoon hoort bij Story_014.
- **De tekst is langer dan in `design.md`**, omdat de vergelijking meer hiaten toonde.
- **Bestaande gebruikers** hebben nooit een vinkje gezet. Hen opnieuw laten akkoord gaan valt buiten Story_012.

### Opgelost na de code review (N43 tot N50)

| Punt | Nagekeken in | Oplossing |
| --- | --- | --- |
| N43 | `toevoegen.tsx`: alle groepen staan standaard aan | De tekst zegt nu dat al je groepen aan staan en dat je ze kan uitzetten |
| N44 | Accounts van voor Story_012, en de live PWA | De tekst zegt dat je het vakje in een oudere versie niet zag |
| N45 | `expo-camera`, `build.gradle` en `MLKitBarcodeAnalyzer.kt` gebruiken ML Kit op Android | Nieuwe zin bij "Camera en QR-code" |
| N46 | `Checkbox` op web | De spatiebalk werkt, via `src/utils/spacebarPress.ts`. Herbruikbaar voor `Radio` |
| N47, N48, N49 | 001, OQ-01, `toFriendlyError` | Drie zinnen verbeterd |
| N50 | `register` | Niet opgelost. Staat bij de bekende beperkingen in `README.md` |

**Bronnen voor N45**, geraadpleegd op 28 december 2026:

- [ML Kit Terms](https://developers.google.com/ml-kit/terms): beelden worden volledig op het toestel verwerkt en gaan niet naar Google. Google krijgt gegevens over werking en gebruik. De maker van de app moet dat melden.
- [ML Kit, Android data disclosure](https://developers.google.com/ml-kit/android-data-disclosure): onder meer merk, model, versie van Android en van de app, en een nummer per installatie.

| Controle | Resultaat |
| --- | --- |
| `npm run test:unit`, `node --test tests/*.test.mjs` | 111 van 111, 98 van 98 |
| `npx tsc --noEmit` (ook voor `cypress/`), `npx expo export -p web` | Alleen de 21 bekende TS2307-fouten, export geslaagd |
| Cypress op die export: `consent`, `regression`, `account` | 10, 23 en 9, allemaal geslaagd. `consent` heeft 1 nieuwe test, voor de spatiebalk en Enter |

Na de laatste kleine tekstwijziging ("standaard aan") zijn de export, `consent` en `account` opnieuw gedraaid.

## Story_014: instellingen en weergave in zwart-wit (deel 2)

- **Datum:** 28 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database en pakketten:** geen wijzigingen

### Hoe het werkt

1. `src/theme/colors.ts` heeft drie paletten. Geen enkel ander bestand heeft nog losse kleuren, een unit test bewaakt dat.
2. `DisplayModeProvider` leest de keuze vóór het eerste scherm en bewaart ze bij elke wijziging.
3. Componenten vragen hun kleuren aan `useColors` en hun stijlen aan `createThemedStyles`. Bij een andere keuze tekenen ze opnieuw, maar ze houden hun ingevulde velden.
4. `displayService.ts` is de enige plaats met opslag: `localStorage` op web en `expo-secure-store` op native. Versie 14.0.1 heeft daarvoor de synchrone `getItem` en `setItem`.

Voor de taal (Story_015) kan dezelfde opbouw dienen: een service die synchroon leest, en een tweede `RadioGroup` in Instellingen.

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `app/(app)/instellingen.tsx`, `profiel.tsx`, `(app)/_layout.tsx` | Nieuw scherm, tandwiel, en Profiel blijft de actieve tab. De Android-terugknop gaat naar Profiel | AC1 |
| `colors.ts`, `useTheme.ts`, `DisplayModeProvider.tsx`, `displayService.ts` | Paletten, keuze en opslag | AC2, AC3, AC9, BR-48, BR-53 |
| `app/_layout.tsx`, `public/index.html` | Statusbalk, en op web de achtergrond en de themakleur | AC2 |
| Alle schermen en componenten met kleuren | Kleuren en randen per weergave | AC4, BR-49 |
| `FocusPressable`, `FocusRing` | Basis van elke knop, met de focusrand en de spatiebalk | AC4, AC8, BR-50 |
| `ErrorText`, `Toast`, `ChoiceChip`, `ChoiceCard`, `SegmentedControl`, `NavItem` | Een icoon, vinkje of streep naast de kleur | AC5, BR-51 |
| `Radio`, `RadioGroup`, `radioKeys.ts` | Echte stijl, en de pijltjestoetsen op web. Ook voor de sterren | AC8 |
| `GroupQrCode` | Altijd zuiver zwart op wit | AC6, BR-52 |
| `Text` en alle rijen | Geen afgekapte tekst. Vanaf 1,3 keer komt onder elkaar wat naast elkaar stond | AC7 |
| `privacy.tsx` | De weergave staat op het toestel en blijft na uitloggen of verwijderen | Story_013, AC5 |

### Controle

| Controle | Resultaat op 28 december 2026 |
| --- | --- |
| `npm run test:unit` | 133 van 133 |
| `node --test tests/*.test.mjs` | 104 van 104 |
| `npx tsc --noEmit` | Alleen de bekende TS2307 (25), en in `cypress/` geen fouten |
| `npx expo export -p web` | Geslaagd |
| Cypress, 18 specs op die export (voor ronde 1) | 149 van 149, waarvan 24 in de nieuwe `display.cy.ts` |

Niet gedraaid in dit deel: de zeven specs `*-database` en `*-privacy`. Dat is voor de rol testing.

Een eerdere run gaf 1 fout in `username`: het nieuwe icoon in `Toast` telde mee in de tekst. De app is aangepast (de `testID` staat nu op de tekst), niet de test.

**Schermafdrukken** van login, Home, Ratings, Toevoegen, Groepen, groepsdetail, Profiel, Instellingen en account verwijderen zijn bekeken in de drie weergaven. Het scanscherm werkt alleen op Android en is niet bekeken. Grote letters bestaan niet in een browser. Daarom is één keer een tijdelijke versie met dubbele letters bekeken. Dat gaf drie verbeteringen: `ChoiceCard`, `MemberRow` en `HotspotCard`. Die drie zijn in ronde 1 opnieuw bekeken. De proef bewijst niet hoe Android het toont.

### Zelf testen op de gsm

1. Kies elke weergave en kijk naar de statusbalk, de tabbalk en een foto.
2. Kies Wit op zwart, sluit de app volledig en open ze opnieuw. Ze mag niet eerst in Normaal flitsen. Log daarna uit.
3. Druk op Instellingen op de Android-terugknop: je komt op Profiel.
4. Zet de letters van je gsm op de grootste stand en ga door elk scherm.
5. Ga met TalkBack door Instellingen: titel, "keuzerondje" en gekozen of niet.
6. Laat iemand de QR-code scannen in elke weergave.

### Keuzes en aandachtspunten

- **Afwijking van `architecture.md`:** `src/state` bevat volgens hoofdstuk 3 alleen de login. Sinds Story_012 staat ook `useRegisterFormStore` daar. De weergave staat bewust niet in `src/state` maar in een provider in `src/hooks`, zoals `useNetwork`. `architecture.md` is niet aangepast, want dat is de rol `adf-architecture`.
- **De spinner is in zwart-wit drie stilstaande bolletjes.** Het wiel van de browser is half doorzichtig.
- **Het nummer van een topper** ("#1") krijgt in zwart-wit ook een vol vlak. Het staat op een foto en viel anders weg. Dat stond niet in `design.md`.
- **De focusrand komt niet na een klik met de muis**, wel met het toetsenbord. Velden tonen hem altijd. Zo doet de browser het ook.
- **Het gekozen cijfer bij de score** heeft in zwart-wit geen aparte rand. De score staat erboven in cijfers en woorden.
- **In Normaal veranderde:** vinkjes en iconen (BR-51), langere namen over meer regels en titels naast de knop (AC7), het tandwiel, en de QR-code in zuiver zwart en wit (K12).
- **Niet in zwart-wit:** het toetsenbord, vragen van Android en schuifbalken in de browser.
- **Vier nieuwe stories in Storybook** geven elk de bekende fout TS2307. Het totaal is nu 25 in plaats van 21. `npm run build-storybook` lukt, maar de stories zijn niet bekeken.

### Ronde 1 na de code review (N51 tot N55)

| # | Oplossing |
| --- | --- |
| N51 | Naam en café bij "Nu actief" krijgen de volle breedte van het vak en breken af. Nieuwe Cypress-test in de drie weergaven, met een naam van 16 tekens |
| N52 | `minWidth: 0` op het invoerveld. Bij grote letters staan "Stijl" en "Alcohol %" onder elkaar. Nieuwe Cypress-test |
| N53 | Bij grote letters staat "Kopieer" onder de code |
| N54 | De focusrand ligt als cirkel rond de ronde knop. `FocusPressable` kan de rand daarvoor aan het kind doorgeven. Nagekeken in de bestaande focustest |
| N55 | Bij grote letters is het bierglas op login weg. Het is alleen versiering |

**Controle:** unit 133 van 133, `node --test` 104 van 104, tsc alleen TS2307 (25), export en `build-storybook` geslaagd. Cypress `display` 28, `regression` 23, `tabs` 5 en `new-beer` 1, allemaal geslaagd. Op de oude code falen de tests voor N51 en N52, zoals het hoort.

**Bekeken op 100 en 200 % in de drie weergaven, met lange teksten:** login, "Nu actief", hotspot, ronde knop, "Nieuw bier", code en leden. 200 % is op web nagebootst.

**Niet aangepast:** in Normaal past het voorbeeld "naam@voorbeeld.be" bij 200 % niet helemaal in het veld. Het label erboven is wel volledig.

## Story_015: Nederlands, Frans en Engels, en afronding van Story_013 (deel 3)

- **Datum:** 28 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database:** geen wijzigingen
- **Pakketten:** `expo-localization` 16.0.1, `i18next` 27.2.17 en `react-i18next` 18.0.5, met `npx expo install`. Ze passen bij SDK 52, React 18 en TypeScript 5.9

### Hoe het werkt

1. `src/i18n/nl.json`, `fr.json` en `en.json` bevatten alle teksten. De sleutels zijn getypt: een typfout of een ontbrekende sleutel is een typefout.
2. `languageService.ts` leest synchroon de bewaarde keuze, anders de eerste taal van het toestel, anders Engels.
3. `LanguageProvider` zet de taal vóór het eerste scherm. De opbouw blijft gelijk bij een wissel, dus velden blijven staan.
4. Een component haalt zijn tekst met `t` uit `useLanguage`.
5. Services gooien een `AppError` met een sleutel. Schermen bewaren die sleutel en geen zin. Zo wisselt een melding mee van taal.
6. Een onverwachte fout krijgt de algemene tekst van het scherm. Een Engelse fout van een pakket komt dus nooit op het scherm.

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `src/i18n/` | Drie vertaalbestanden, `translate`, enkelvoud en meervoud, getallen en datums, `AppError` | AC2, AC5, AC7, BR-56 |
| `languageService.ts`, `LanguageProvider.tsx`, `useLanguage.ts`, `app/_layout.tsx` | Kiezen, lezen en bewaren | AC1, AC3, AC9 |
| `LanguagePicker.tsx`, `login.tsx`, `instellingen.tsx`, `RadioGroup` | De taal kiezen | AC2 |
| Alle schermen, componenten en services met tekst | Sleutels in plaats van zinnen | AC4, AC8 |
| `DeleteAccountConfirm.tsx`, `privacy.tsx` | Eén sleutel voor het woord | AC6, BR-58 |
| `app.json` | De toestemmingsvragen van iOS in drie talen | BR-56 |
| `public/index.html` | `lang` staat juist vóór de app laadt, en "zet JavaScript aan" in drie talen | AC8 |
| `.storybook/preview.tsx` | Een knop "Taal" | |
| `WeekStats.tsx` | De cijfers staan bovenaan gelijk, want "nouveau style" loopt over twee regels | |
| `tests/support/dutch.ts`, `tests/unit/setup.ts`, `cypress/support/e2e.ts` | Bestaande tests vast in het Nederlands | AC10 |

**Aangepaste bestaande tests, geen enkele is verwijderd:**

- `photo-service.test.mjs` controleert de letterlijke zin over een onleesbare foto, want de constante is weg. De zin over de camera staat nu in het vertaalbestand en niet meer in het antwoord van de service.
- `display.cy.ts` verwacht één extra Tab in Instellingen: de taalkeuze.

### Privacytekst opnieuw vergeleken met de code (Story_013, AC1 en AC5)

| Onderwerp | Bron | Resultaat |
| --- | --- | --- |
| Taalkeuze op het toestel, ook na uitloggen en verwijderen | `languageService.ts`, `clearSession` | **Toegevoegd** |
| Zonder keuze: alleen de toesteltaal lezen, niets bewaren | `readLanguage` | **Toegevoegd** |
| Weergave op het toestel | `displayService.ts` | Klopt |
| Woord en knop bij account verwijderen, "Open in kaart" | Dezelfde sleutels als de schermen | Klopt nu vanzelf in elke taal |
| Foto's, locatie, groepen, QR-code, naam, offline, Supabase, Vercel, akkoord | Tabel bij Story_013 hierboven, die code veranderde alleen van tekst | Klopt |

De drie versies hebben dezelfde sleutels en dezelfde betekenis. De versiedatum blijft 28 december 2026. De Nederlandse zinnen die er al stonden, zijn niet gewijzigd. OQ-04 blijft open.

### Review ronde 1: N56 tot N62 opgelost

| # | Oplossing |
| --- | --- |
| N56 | "Coordonnées GPS" op de twee plaatsen in de Franse privacytekst |
| N57 | Nieuw scherm `app/+not-found.tsx` in drie talen en drie weergaven, met een knop naar het begin (52 hoog). Wie niet ingelogd is, komt zo op login |
| N58 | "1er févr. 2026" in het Frans, in `formatLocalDate`. De verwachting in `language.cy.ts` is nu "1er janv. 2026" |
| N59 | Na een keuze gaat de focus terug naar de taalknop, met `moveFocus` uit `useScreenReaderFocus.ts`. Op Android gaat de schermlezer erheen, maar dat is niet getest |
| N60 | Bij grote letters staan score en label op login onder elkaar. Het label heeft dan een kleinere ronding, zodat twee regels erin passen |
| N61 | "Early Saturday" in het Engels. Het Nederlands is niet gewijzigd |
| N62 | De vier voorgestelde Franse teksten |

Nieuwe tests: 9 in Cypress voor het onbekende adres, 2 voor de focus (Enter en spatiebalk), en 4 unit tests voor "1er" en de nacht. `pressKey` kent nu ook Enter. Er is geen test versoepeld.

### Controle

De volledige suite is na ronde 1 opnieuw gedraaid door testing: 222 van 222, zie `test-results.md`.

| Controle | Resultaat |
| --- | --- |
| `npm run test:unit` | 191 van 191 geslaagd |
| `node --test tests/*.test.mjs` | 104 van 104 geslaagd |
| `npx tsc --noEmit` | Alleen de 25 bekende TS2307-fouten van `@storybook/react` |
| `npx expo config --type public` | Geen fouten |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| Cypress na ronde 1: `language`, `display`, `regression`, `consent`, `safe-area` | 113 van 113 geslaagd: 42, 28, 23, 10 en 10 |
| Volledige Cypress-suite, na ronde 1 (testing) | 26 specs, 222 van 222 geslaagd |

- De eerste volledige Cypress-run had 9 fouten: `fonts` (3), `login` (2), `register-database` (1) en `safe-area` (3). De taalknop maakte het bovenste deel van login te hoog, waardoor de knop Inloggen op lage schermen uit beeld viel. Dat is opgelost in de app (`LoginHero.tsx` en `LanguagePicker.tsx`), niet in de tests. De volledige runs daarna slaagden.
- Schermafdrukken van 15 schermen in het Frans en Engels op 360 px bekeken: geen Nederlands en niets afgekapt. Login en het nieuwe scherm zijn na ronde 1 opnieuw bekeken in het Frans en Engels, in Normaal en Wit op zwart, op 100 % en 200 % (nagebootst op web): niets overlapt of is afgekapt.
- Storybook bouwt. De stories zelf zijn niet bekeken.
- Niet getest: een echt Android- of iOS-toestel, TalkBack, de toestemmingsvensters en het scanscherm.

### Zelf testen op de gsm

1. Maak en installeer eerst een nieuwe Android-build.
2. Verwijder de app-gegevens, zet je gsm in het Frans en open de app. Doe het ook in het Duits: dan is ze Engels.
3. Vul registreren half in, wissel van taal en kijk of alles er nog staat.
4. Kies Engels, sluit de app volledig en open ze opnieuw. Er mag geen andere taal flitsen. Log daarna uit.
5. Weiger de camera en de locatie in het Frans en lees de uitleg.
6. Zet vliegtuigmodus aan in het Frans.
7. Tik in het Frans op "Supprimer le compte". Typ VERWIJDER: de knop blijft uit. Annuleer.
8. Kijk of datums in het Frans en Engels kloppen, bij Notes op "Plus récentes".
9. Ga met TalkBack door login en Instellingen in het Frans.
10. Zet de letters op de grootste stand en bekijk Groepen en Instellingen in het Frans.

### Keuzes en aandachtspunten

- **Alleen de eerste taal van het toestel telt.** Een toestel met Duits en daarna Nederlands start in het Engels. Zo staat het in BR-54.
- **Meervoud:** Hermes op Android heeft geen `Intl.PluralRules`. i18next valt dan terug op een regel die fout is voor Frans ("0 bière" is enkelvoud). Daarom kiest `countKey` zelf tussen `one` en `many`. Een test verbiedt `{{count}}`.
- **Datums** gebruiken `toLocaleDateString`, zoals voorheen. Of Android elke taal goed toont, is nog na te kijken op de gsm.
- **De Android-vensters** volgen de taal van Android. De app geeft in haar eigen taal uitleg.
- **`locales` in `app.json`** werkt in SDK 52 alleen voor iOS. Een iOS-build is er niet, dus dat is niet getest.
- **`manifest.json`** blijft Nederlands, want het is één vast bestand.
- **De titel van de webpagina** is in elke taal "Bierapp".
- **Een naam die niet te lezen is** komt nu als leeg uit de service. Het scherm toont "Onbekend", "Inconnu" of "Unknown".
- **De naam van een taal** staat altijd in die taal zelf, ook in "Choisir la langue, actuellement Français".
- **"Join" is in het Frans "Entrer".** "Rejoindre" laat op 360 px te weinig plaats voor de code.
- **Café is in het Engels "bar"**, want daar is een café een koffiezaak.
- **De kaart met het bierglas op login is 24 lager** (196 in plaats van 220). De taalknop maakte de bovenste rij hoger, waardoor "Inloggen" op een laag scherm net buiten beeld viel. Negen bestaande Cypress-tests vonden dat. De app is aangepast, niet de tests.
- **Na een tik op een taal sluit de kaart.** Met de pijltjestoetsen blijft ze open, zodat de focus niet verdwijnt.
- **`CLAUDE.md`** zegt nog dat alle teksten Nederlands zijn. Dat is niet aangepast. B4 in `stories.md` gaat voor.

### Best na te lezen door Loïc

| # | Taal | Zin | Bedoeld als |
| --- | --- | --- | --- |
| 1 | FR | Rejoins la bande. | Join de crew. |
| 2 | FR | Entrer | Join (knop naast de code) |
| 3 | FR | Tape-le ici et tu en fais partie. | Typ hem hier en je zit erin. |
| 4 | FR | CAFÉ DE LA SEMAINE | HOTSPOT VAN DE WEEK |
| 5 | FR | · une note ces 3 dernières heures | · rating in de laatste 3 uur |
| 6 | FR | Quel goût a-t-elle ? (facultatif) | Hoe smaakt hij? (optioneel) |
| 7 | FR | Les affichages en noir et blanc aident les personnes malvoyantes. | De zwart-witte weergaven zijn er voor wie slecht ziet. |
| 8 | FR | Si tu en étais le créateur, le membre qui en fait partie depuis le plus longtemps devient le nouveau créateur. | Was jij de maker, dan wordt het lid dat er het langst in zit de nieuwe maker. |
| 9 | FR | La date de création de ton compte est considérée comme la date de ton accord. | De aanmaakdatum van je account geldt als datum van je akkoord. |
| 10 | FR | Il reçoit alors les coordonnées GPS de ta position. | Die krijgt dan je coördinaten. |
| 11 | EN | @ Your local | @ Je stamcafé |
| 12 | EN | As soon as someone in your group rates a beer, it appears here. Go first! | Zodra iemand in je groep een bier raat, verschijnt het hier. Begin zelf! |
| 13 | EN | Don't want that? Then just carry on and post. | Wil je dat niet? Post dan gewoon verder. |
| 14 | EN | The black and white displays are for people with low vision. | De zwart-witte weergaven zijn er voor wie slecht ziet. |
| 15 | EN | Early Saturday | Zaterdagnacht (tussen 0 en 6 uur) |

---

## Story_016 en Story_017: profielfoto en groepsbanner (deel 4)

- **Datum:** 28 december 2026
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database:** `supabase/migrations/008_group_banner.sql` is uitgevoerd in Supabase, gezien op 29 december 2026. Zonder 008 zien leden de banner niet, wordt het pad niet gecontroleerd en wordt de banner niet leeg bij een nieuwe maker. De profielfoto heeft 008 niet nodig.
- **Pakketten:** geen nieuwe

### Hoe het werkt

- **Volgorde (ADR006):** uploaden, huidig pad lezen, nieuw pad bewaren, en pas dan het oude bestand wissen. Bij verwijderen wordt eerst het pad leeg en dan pas het bestand gewist.
- **Een bewaarfout:** weigert de database, dan gaat de nieuwe upload weg. Kwam er geen duidelijk antwoord, dan leest de app het pad opnieuw. Staat het nieuwe pad er toch, dan is het gelukt. Anders volgt een fout, en blijft de upload staan (N67).
- **Links:** elk scherm vraagt al zijn links in één aanvraag.
- **Rechten:** de database bepaalt wie leest en schrijft. De app verbergt alleen de knop.

### Wat is er gewijzigd

| Bestand | Wijziging | Voor |
| --- | --- | --- |
| `supabase/migrations/008_group_banner.sql` | Nieuw: leden lezen de banner, een check op het pad, en een trigger die de banner leegmaakt bij een nieuwe maker | 017 AC1, AC3 tot AC6 |
| `photoService.ts` | `replaceStoredPhoto`, `removeStoredPhoto` en `toStoredPhoto`, gedeeld door profielfoto en banner | 016 AC2 tot AC4, 017 AC8 |
| `avatarService.ts` | Nieuw: eigen profielfoto lezen, bewaren en verwijderen | 016 AC1 tot AC4 |
| `groupService.ts` | `getMyGroupList`, `getGroupDetail`, `saveGroupBanner`, `removeGroupBanner` | 017 AC1, AC3, AC8 |
| `ratingService.ts`, `homeService.ts`, `authService.ts` | Lezen ook de profielfoto van de auteur en van jezelf | 016 AC1 |
| `useAuthStore.ts` | Bewaart de eigen foto. Een laat antwoord zet een oude foto niet terug | 016 AC1, AC3 |
| `PhotoManager.tsx`, `usePhotoManager.ts` | Nieuw: één kaart voor profielfoto en banner | 016 AC5, AC6, 017 AC8 |
| `Avatar.tsx` | Foto, of één hoofdletter zonder foto of als de foto niet laadt | BR-61 |
| `GroupBanner.tsx`, `GroupCard.tsx`, `MemberRow.tsx`, `AvatarStack.tsx`, `FeedCard.tsx`, `MenuRow.tsx` | Tonen de foto of banner. `MenuRow` kan uit staan | 016 AC1, AC6, 017 AC1, AC7 |
| Schermen Profiel, Home, Groepen, groepsdetail en privacy | Gebruiken het bovenstaande | 016, 017 |
| `nl.json`, `fr.json`, `en.json` | Nieuwe teksten en een aangevulde privacytekst | 016 AC7, 017 AC8, AC9 |

### Privacytekst vergeleken met de code

| Zin | Code | Klopt |
| --- | --- | --- |
| Verborgen locatiegegevens bewaren we niet, ook niet bij een profielfoto of banner | Alle foto's gaan door `uploadPhoto`, die een nieuwe JPEG maakt. Cypress zoekt de gps-gegevens in de upload van de profielfoto | Ja |
| Bij een profielfoto of banner halen we geen locatie op | `usePhotoManager` gebruikt `locationService` niet | Ja |
| Je profielfoto zien alleen de leden van je groepen | Policy uit 002, nagekeken met de echte database | Ja |
| De banner zien alleen de leden, en alleen de maker beheert hem | Policy uit 008 en `groups_update_creator` uit 001 | **Pas na 008**. Tot dan ziet alleen de maker hem |
| De app verwijdert het oude bestand. Mislukt dat, of mislukt het bewaren van een nieuwe foto, dan kan een los bestand achterblijven dat alleen jij kan openen (aangepast na N67, in drie talen) | `removeUnusedPhoto` en `savePhotoPath`. Geen rij verwijst nog naar het bestand | Ja |
| Na het verwijderen van je account heeft een groep met een nieuwe maker geen banner | Trigger uit 008. `deleteAllMyPhotos` wist de map | **Pas na 008**. Tot dan blijft er een pad naar een gewist bestand staan |

### Controle

| Controle | Resultaat |
| --- | --- |
| `npm run test:unit` | 241 van 241 geslaagd |
| `node --test tests/*.test.mjs` | 110 van 110 geslaagd |
| `npx tsc --noEmit` | Alleen de 25 bekende TS2307-fouten van `@storybook/react` |
| `npx tsc --noEmit -p cypress/tsconfig.json` | Geen fouten |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| 008 op een lokale wegwerp-Postgres (PGlite) | 19 van 19 geslaagd, met 001 tot 006 en nagebootste `auth` en `storage` |
| Cypress, nagebootst: `profile-photo`, `group-banner` | 19 van 19 en 15 van 15 geslaagd |
| Cypress, echte database: `photo-banner-database` | 6 geslaagd, **2 overgeslagen** omdat 008 niet uitgevoerd is |
| Cypress: `photo`, `display`, `language`, `account`, `create-group` | 12, 28, 42, 9 en 1, alle geslaagd |

- De eerste run van `group-banner` had 5 fouten, alle in de test zelf: vier keer een verkeerde vorm van `cy.intercept`, en één keer stond de knop buiten beeld na het sluiten van de kaart.
- Schermafdrukken van Home, Profiel, de open kaart, Groepen en het groepsdetail bekeken in Normaal, in het Nederlands.
- In bestaande tests zijn alleen nagebootste pakketten en testgegevens aangevuld. Er is geen verwachting versoepeld.
- Niet getest: een echt toestel, de camera, TalkBack, 008 op de echte Supabase, en de volledige Cypress-suite.

### Opgelost na de code review (N63 tot N67)

| # | Oplossing |
| --- | --- |
| N63 | Elke aanvraag van een fotowijziging heeft een limiet: 60 seconden voor de upload, 30 seconden voor de rest. Daarna breekt de app ze echt af (`AbortController`), op web en Android. De wachtrij komt dus altijd vrij, ook bij "Account verwijderen". Nieuw bestand: `src/services/photoChangeClient.ts` |
| N64 | `useLoadOnFocus` geeft niets meer terug. Een Cypress-test bewaakt het. Zonder de oplossing faalt die test |
| N65 | Eén taak, `restorePhotoTest`, probeert elke stap en meldt pas op het einde wat mislukte. Wat vooraf niet gelezen is, wijzigt ze niet |
| N66 | Twee tests voor een late lading van de banner, op het detail en in de lijst. BR-67 heeft een test met de echte database en een wegwerpaccount. Ze heeft 008 nodig |
| N67 | De app wist een nieuwe upload alleen als de database de wijziging weigert: een 4xx met een foutcode. Bij geen antwoord, een afgebroken aanvraag of een 5xx leest ze het pad opnieuw. Staat de nieuwe foto er, dan is het gelukt. Anders volgt een fout en blijft het bestand staan |

- **Een afgebroken upload** kan toch aangekomen zijn. De app wist dat pad daarom, ook met een limiet. Bij een duidelijke weigering van de server hoeft dat niet.
- **Een afgebroken bewaring** volgt de herleesregel van ADR006, zoals aangepast na N67.
- **De privacytekst** in `design.md` (`privacy.howLong.text`) toont nog de vorige zin. De tekst in de app gaat voor.
- **Laden en het posten van een rating** hebben geen limiet, zoals voorheen.
- **Een tweede Supabase-client** was nodig, want `remove()` van Supabase Storage aanvaardt geen signaal. Hij bewaart geen eigen sessie en gebruikt de login van de gewone client.
- **Na een stilgevallen upload** duurt het hoogstens ongeveer 2 minuten voor de volgende wijziging begint: 60 seconden, en dan het opruimen.
- **Een aanvraag van een fotowijziging wordt niet vanzelf herhaald** na een netwerkfout. De server kan anders een lange wachttijd opleggen.
- **De limiet dekt niet** het laatste deel van "Account verwijderen" (`delete_own_account` en uitloggen). Dat was al zo.
- **BR-67 zonder 008:** de overdracht is één keer nagespeeld op de echte database. Het andere lid werd de maker en het pad van de banner bleef staan, zoals verwacht. Het wegwerpaccount en de groep zijn opgeruimd.
- **Aangepaste test:** `account.test.mjs` kent nu de tweede client, en eist dat die geen eigen sessie bewaart. In `storedPhoto.test.ts` heeft de geweigerde upload nu een status, zoals bij Supabase.
- **`gsm-tests.md`** heeft een deel 4: test 79 tot 95 voor maker, lid en buitenstaander.

| Controle na de review | Resultaat |
| --- | --- |
| `npm run test:unit` | 251 van 251 geslaagd |
| `node --test tests/*.test.mjs` | 110 van 110 geslaagd |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| Cypress | 93 geslaagd, 3 overgeslagen omdat 008 ontbreekt: `profile-photo` 20, `group-banner` 17, `photo-banner-database` 6 (+3), `photo` 12, `photo-privacy` 6, `account` 9, `register-database` 1, `create-group` 1, `offline` 21 |

Na N67 opnieuw gedraaid: unit 263 van 263, node 110 van 110, `tsc` alleen de bekende TS2307, `profile-photo` 20 van 20 en `group-banner` 17 van 17. De andere cijfers in de tabel zijn van vóór N67.

Het afbreken op Android is nagekeken in de code van React Native en getest met een nagebootst netwerk, **niet op een toestel**. Dat is test 85 in `gsm-tests.md`.

### Opgelost na het testen (T4)

- **Oorzaak:** in de gewone webexport kregen `expo-network` en `expo-image-manipulator` dezelfde verkleinde naam. Daardoor kreeg `expo-network` de verkeerde module en bleef de offline-balk weg.
- **Oplossing:** `expo-image-manipulator` zit niet meer in de webbundel, want web gebruikt een canvas. Het maken van de JPEG staat nu in `photoJpeg.ts` (Android) en `photoJpeg.web.ts` (web), met de gedeelde instellingen in `photoJpegSettings.ts`. Het gedrag is gelijk gebleven.
- **Geen botsing meer:** van alle geïnstalleerde pakketten gebruiken alleen deze twee `registerWebModule`. In de gewone webexport blijft er één over, die van `expo-network`. In de Android-export zit `ExpoImageManipulator` nog wel.
- **Test:** `tests/web-bundle.test.mjs` faalt als `expo-image-manipulator` terugkomt op web, of als een tweede Expo-pakket in de webbundel `registerWebModule` gebruikt.

| Controle na T4 | Resultaat |
| --- | --- |
| `npm run test:unit` | 263 van 263 geslaagd |
| `node --test tests/*.test.mjs` | 112 van 112 geslaagd, waarvan 2 nieuw |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| `npx expo export -p web` en `-p android` | Geslaagd, naar mappen buiten de repo |
| Cypress op de **gewone** webexport | 73 van 73 geslaagd: `offline` 21, `photo` 12, `profile-photo` 20, `group-banner` 17, `login` 3 |

De volledige Cypress-suite moet nog opnieuw op een gewone export, door `adf-testing`. De Android-export bewijst alleen dat de module in de bundel zit, niet dat ze werkt op een toestel.

### Na het uitvoeren van 008

Draai `npx cypress run --spec cypress/e2e/photo-banner-database.cy.ts`. Dan moeten er 9 van 9 slagen en mag er geen enkele overgeslagen worden.

### Keuzes en aandachtspunten

- **Fotowijzigingen gaan na elkaar.** Zo blijft er geen bestand achter bij twee wijzigingen tegelijk. Account verwijderen wacht mee, dus een trage upload vertraagt dat, met een limiet (N63).
- **De eigen foto komt altijd uit de store**, op elk scherm.
- **Leeg is `''` of `null`.** De app bewaart `''`, de trigger zet `null`. Beide betekenen: geen foto.
- **De check in 008 is `not valid`.** Bestaande rijen worden niet nagekeken, nieuwe en gewijzigde wel.
- **Een los bestand kan blijven staan** als het wissen mislukt, of als er na het bewaren geen duidelijk antwoord kwam. Alleen de eigenaar kan het openen. Het verdwijnt met het account.
- **De test herkent 008** door een fout pad te zetten op een eigen wegwerpgroep. Die groep, de testfoto's en de profielfoto van de testaccounts worden achteraf opgeruimd of hersteld.
- **`README.md` en `CHANGELOG.md`** zijn niet aangepast. Dat is voor `adf-documenter`. In de tabel met migraties moet 008 erbij.

## Story_018 tot Story_022: feedback van testers (deel 1)

**Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn.

Gebouwd op 28 december 2026 op de branch `feedback-testers`, in de volgorde 018, 019, 020, 022, 021. Geen databasewijziging en geen nieuwe pakketten.

### Wat is er gewijzigd

| Story | Oplossing | Tests |
| --- | --- | --- |
| 018 | `ExpandableText` toont 3 regels met "Meer tonen". De volledige tekst staat ook in een vak zonder hoogte, om te meten. De knop komt pas na het meten | `expandable-text.cy.ts` |
| 019 | `useRatingToastStore` geeft de melding door aan Home, en `useRatingToast` toont ze 3 seconden. Een nieuw nummer bouwt het formulier opnieuw op, dus het is leeg en staat bovenaan | `after-post.cy.ts`, `ratingToastStore.test.ts` |
| 020 | `TopBeerRow` met pijl. `layoutTopBeers` kiest de breedte van de kaarten | `top-beers-row.cy.ts`, `topBeerLayout.test.ts` |
| 022 | `feedService` laadt per 20 met een cursor (tijd en id). `RatingFeed` en `useRatingFeed` zijn dezelfde voor Home, groep en café. Mijn ratings toont er 20 tegelijk | `feeds.cy.ts`, `feeds-database.cy.ts`, `feedPages.test.ts`, `feedService.test.ts` |
| 021 | Nieuw scherm `cafe/[id]`, met `cafeService`. `useGoBack` voor de pijl en de Android-terugknop | `cafe.cy.ts`, `feedService.test.ts` |

### Hoe de feed laadt

- **21 rijen vragen, 20 tonen.** Komt de 21e mee, dan staat er "Meer laden". Alleen de foto's van de getoonde 20 krijgen een link.
- **De cursor is de ruwe tekst** uit de database, met de microseconden. `feeds-database.cy.ts` bewijst dat de echte Supabase hem aanvaardt.
- **Terug op Home** vraagt de app één keer zoveel ratings als er al stonden. `mergeRefreshed` zet ze voor de rest, zonder dubbels of gaten.
- **Aantal aanvragen:** Home doet er evenveel als voorheen. Het groepsdetail doet er één meer, voor de feed, maar vraagt nog altijd alle links in één keer.
- **Eén functie** (`toFeedRating`) zet de rijen om, voor Home en voor de feed.
- **Meer dan 1000 rijen:** `readAllRows` leest door voor de scores van een café en voor Mijn ratings. Een feed ververst hoogstens 999 ratings tegelijk.

### Aangepaste tests

- **`safe-area.cy.ts`:** de twee tests van de hotspot verwachten nu het café, met terug naar Home. `cleanup.cy.ts` hoefde niet te wijzigen. `group-qr.cy.ts` scrolt nu naar de code.
- **`regression.cy.ts` en `location.cy.ts`:** drie tests openen na het posten eerst weer Toevoegen, want Home staat dan open (Story_019).
- **`fakeBackend.ts`:** `selectRatings` filtert, sorteert en begrenst nu zoals de database. `regression.cy.ts` gebruikt dat ook.
- **`translations.test.ts`:** "Café" (Frans) en "rating(s)" (Engels) zijn terecht gelijk aan het Nederlands.

### Keuzes en aandachtspunten

- **Na het posten staat Home op "Alles"**, anders kan de nieuwe rating achter een filterchip verborgen zitten.
- **De gekozen groepen op Toevoegen blijven na het posten staan**, zoals voorheen. Zo deelt niemand per ongeluk weer met een groep die hij uitzette.
- **"Meer laden" telt niet meer** als de lijst intussen anders eindigt. De gebruiker tikt dan opnieuw.
- **Terug bij tabs** gaat nu naar het vorige scherm (`backBehavior="history"`), ook met de Android-knop. Vroeger was dat altijd Home.
- **`/details/<id>`** stuurt nog door naar Home. Dat wijzigt met Story_023.
- **Een tik op de reviewtekst** doet nog niets. Tekst en knop staan al los van elkaar voor Story_023.
- **De webserver op poort 8081** volgde geen wijzigingen op. De tests liepen daarom op een eigen server op 8082, met `CYPRESS_BASE_URL`.

### Nog te testen op toestel

De Android-terugknop (vanaf het café, een groep en Instellingen), "Meer tonen" met grote letters, de pijl bij de toppers met de vinger, en TalkBack.

### Controle

| Controle | Resultaat |
| --- | --- |
| `npm run test:unit` | 292 van 292 geslaagd |
| `node --test tests/*.test.mjs` | 112 van 112 geslaagd |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |
| Cypress, alles | 314 geslaagd, 1 gefaald, 3 overgeslagen omdat 008 ontbreekt |

De ene fout was `group-qr.cy.ts`: het groepsdetail is langer door de feed, dus de code schoof uit beeld. De test scrolt er nu naartoe en slaagt (3 van 3). De volledige suite is daarna niet opnieuw gedraaid.

## Story_023 en Story_024: feedback van testers (deel 2)

**Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn.

Gebouwd op 28 december 2026, na de reviewpunten van deel 1. Geen databasewijziging en geen nieuwe pakketten.

| Punt | Oplossing | Tests |
| --- | --- | --- |
| N68 | Elk scherm met een terugknop gebruikt `useGoBack(parent)`. Op Home verlaat de Android-knop de app | `backNavigation.test.ts`, met de echte `TabRouter` |
| N69 | `useRatingFeed` onthoudt de groepen achter de lijst. Zijn ze anders, dan begint de lijst opnieuw | `feeds.cy.ts`, `feedPages.test.ts` |
| N70 | Een trage post springt niet meer weg uit een ander scherm. De melding hoort bij wie postte | `after-post.cy.ts` |
| 023 | Detailscherm `details/[id]`. `OpenRatingButton` is het deel van een kaart dat opent | `rating-detail.cy.ts`, `feedService.test.ts` |
| 024 | Nieuw scherm `topbier/[id]` met `topBeerService`. `TopBeerCard` is een knop | `top-beer.cy.ts`, `feedService.test.ts`, `topBeerPeriod.test.ts` |

### Keuzes en aandachtspunten

- **Detail blijft in de tabs, zonder extra Stack.** Een ander id krijgt een nieuw scherm, en terug gaat telkens naar de lijst. De unit tests bewijzen dat, ook voor Home, topbier, detail en twee keer terug.
- **De tests van N68** gebruiken de echte router en de echte terugfuncties. Alleen expo-router en het toestel zijn nagebootst. De knop zelf test je op een gsm.
- **Terug vanaf een groep** gaat naar het vorige scherm. Meestal is dat Groepen, en na een rechtstreekse link altijd.
- **De reviewtekst staat nu onder de kop van de kaart**, over de volle breedte. Zo staat er geen knop in een knop. Een tik erop opent ook het detail, maar is geen extra stop voor de schermlezer.
- **Topper en lijst** gebruiken dezelfde functie (`readRatingsSince`) en hetzelfde begin, dat Home in de link meegeeft. Wijkt dat meer dan een dag af, zoals in een oude link, dan gelden de laatste 7 dagen.
- **`DetailStatus` en `useDetail`** zijn gedeeld: niet gevonden, fout en skelet zijn op elk detailscherm gelijk.
- **Bij een detail blijft de tab Home actief**, ook als je vanuit een groep of Mijn ratings kwam.

### Aangepaste tests

- **`cleanup.cy.ts`:** `/details/1` toont nu "Rating niet gevonden" in plaats van door te sturen. Uitgelogd blijft het login.
- **`ratingToastStore.test.ts`:** de meldingen hebben nu een gebruiker. **`translations.test.ts`:** "Rating" is ook Engels.

### Controle

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 316 van 316 en 112 van 112 geslaagd |
| Cypress, alles | 388 geslaagd, 0 gefaald, 3 overgeslagen omdat 008 ontbreekt |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |

Nog te testen op toestel: de Android-terugknop vanaf elk scherm, en TalkBack op de kaarten.

## Story_025 en Story_026: feedback van testers (deel 3)

**Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn.

Gebouwd op 28 december 2026, na de reviewpunten van deel 2. Eén nieuwe migratie: `009_likes.sql`, uitgevoerd in Supabase, gezien op 29 december 2026. Geen nieuwe pakketten.

| Punt | Oplossing | Tests |
| --- | --- | --- |
| N72 | Een groep en de scanner gaan met `backToGroups` (`dismissTo`) altijd naar de lijst | `safe-area.cy.ts`, `backNavigation.test.ts` |
| N73 | Het label van een kaart noemt ook stijl, café, groep, tijdstip, plaats en datum. Bij een topper ook het aantal | `rating-detail.cy.ts`, `top-beer.cy.ts` |
| N74 | Zonder vorig scherm gaat elk scherm naar Home. De unit test drukt door tot de app sluit | `backNavigation.test.ts` |
| 025 | `likeService`, `useLikeStore`, `LikeButton` en `LikersCard` | `likes.cy.ts`, `likes-database.cy.ts`, `likeService.test.ts`, `likeStore.test.ts` |
| 026 | Scherm `uitleg.tsx`, `useIntro`, `hasSeenIntro` en `markIntroSeen` | `intro.cy.ts`, `intro.test.ts`, `register-database.cy.ts` |

### Keuzes en aandachtspunten

- **De tabel `rating_likes` heeft een eigen `id` als sleutel**, met `unique (rating_id, user_id)`. Met die twee als primaire sleutel ziet de API de tabel als koppeltabel tussen ratings en profiles, en weigert ze elke vraag met `author:profiles(...)` (PGRST201). Dan vallen alle feeds weg, ook in de live PWA. Nagekeken met leesvragen op de echte API, waar groups en profiles dat al tonen. De coördinator bevestigde het met een echte Postgres en PostgREST 12, 13 en 14: met de samengestelde sleutel breken de feeds, met deze vorm werken feeds en rechten.
- **Eén store voor alle likes.** Feed en detail kloppen dus altijd met elkaar. Een antwoord dat ouder is dan je laatste tik telt niet.
- **Een fout bij het laden blijft stil.** Er staat dan geen hartje, ook geen 0. Zo werkt de app zonder 009.
- **Privacytekst:** "Je kan een like weer weghalen zolang je de rating kan zien." Wie een groep verlaat, kan dat daar niet meer (B9). De versiedatum is 29 december 2026, zoals in het ontwerp.
- **De uitleg telt als gezien zodra ze uit beeld gaat**, dus ook met de terugknop van de browser. Dat staat als `seen_intro` in de metadata van het account.
- **De app vraagt en bewaart dit met een gewone aanvraag** (`userMetadata.ts`), niet met `getUser` of `updateUser`. Die raken de sessie op het toestel aan, ook als er intussen iemand anders ingelogd is (N75). Ook `updateUsername` doet het zo. Daarna vernieuwt `refreshSession` de login, zodat de nieuwe naam er ook zonder internet staat. Die functie kijkt wel na of dezelfde login er nog is.
- **Een like bewaren stopt na 15 seconden** (`withTimeLimit`). Dan springt het hartje terug met de gewone melding (N76).

### Aangepaste tests

- **Exacte labels** in `rating-detail.cy.ts` en `top-beer.cy.ts` zijn langer door N73. De versiedatum in `consent.cy.ts` en `language.cy.ts` is nieuw.
- **`backNavigation.test.ts`:** een link naar Instellingen gaat naar Home in plaats van Profiel (N74).
- **`fakeBackend.ts` en `cy.login`:** deze accounts zagen de uitleg al. test1 en test2 krijgen dat echt in hun metadata. **`display.cy.ts`:** één Tab-stap extra op Instellingen.

### Controle

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 351 van 351 en 112 van 112 geslaagd |
| Cypress, alles | 447 geslaagd, 0 gefaald, 8 overgeslagen: 3 wachten op 008 en 5 op 009 |
| `009_likes.sql` in PGlite, na 001 tot 008 en twee keer na elkaar | Geslaagd, ook voor een buitenstaander en een gewist account. Niet uitgevoerd in Supabase |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |

Nog te testen op toestel: de hartjes na het uitvoeren van 009, de uitleg met de Android-terugknop, en TalkBack op beide.

## Story_027: de eisen van de opdracht (deel 4)

**Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn.

Gebouwd op 28 december 2026, samen met de reviewpunten N75 en N76. Geen nieuwe migratie of pakketten. De README is voor de documenter.

| Eis | Waar in de code | Resultaat |
| --- | --- | --- |
| Login, registreren, ingelogd blijven | `app/login.tsx`, `authService.ts`, `secureSessionStorage.ts` | In orde. Titels zijn nu een kop |
| `.adf` en agents in git | `.gitignore`, `requirements.test.ts` | In orde. Een test bewaakt dit |
| Native: camera en foto | `photoService.ts`, `usePhotoManager.ts`, `scan.tsx` | In orde |
| Native: locatie | `locationService.ts`, `LocationField.tsx` | In orde |
| Instellingen: taal en weergave | `instellingen.tsx` | In orde |
| Instellingen: naam en profielfoto | `instellingen.tsx`, `profiel.tsx`, `useProfileCardStore.ts` | Aangepast: nieuwe kaart Profiel |
| Kop en terugknop | `ScreenHeader.tsx` en alle schermen | Aangepast: elke titel is een kop voor de schermlezer, en een groep die niet laadt heeft ook een kop |
| Laadstaat, lege staat en fout | `DetailStatus.tsx`, `groepen/[id].tsx` | Aangepast: een groep die niet bestaat heeft een knop naar Home. Bij een fout staat er "Er ging iets mis" met "Opnieuw proberen" |
| Marges en kaarten | `WeekStats.tsx`, `groepen/[id].tsx` | Aangepast: de cijfers van je week raken elkaar niet, en de groepscode breekt niet af op 360 breed |
| Knoppen minstens 48, met label en rol | `consistency.cy.ts` | In orde op alle schermen uit die test |
| Geen losse kleuren of teksten | `src/theme/colors.ts`, `src/i18n` | In orde |

### Keuzes en aandachtspunten

- **De gevraagde kaart staat in het geheugen, niet in de URL.** Profiel leest ze één keer. Zo opent een later bezoek of herladen niets. Wordt er nog een foto of naam bewaard, dan blijft die kaart staan.
- **Past de groepscode niet naast "Kopieer", dan staat de knop eronder.**
- **Opgeruimd:** alleen drie onnodige exports. De vier delen lieten geen ongebruikte sleutels of componenten achter. Oudere ongebruikte code van het startproject, zoals `ItemCard`, `Container` en `Menu`, bleef staan.
- **Aangepaste tests:** `display.cy.ts` heeft twee Tab-stappen extra op Instellingen. `intro.test.ts`, `username.test.ts` en `username.test.mjs` bootsen de gewone aanvraag van N75 na.

### Controle

| Controle | Resultaat |
| --- | --- |
| Unit tests en `node --test` | 369 van 369 en 112 van 112 geslaagd |
| Cypress, alles | 480 geslaagd, 0 gefaald, 8 overgeslagen: 3 wachten op 008 en 5 op 009 |
| `npx tsc --noEmit`, ook voor Cypress | Alleen de bekende TS2307 |
| `npx expo export -p web` | Geslaagd, naar een map buiten de repo |

De schermen zijn nagekeken met schermafdrukken op 360x740 in Normaal, met een nagebootste backend. Het scanscherm staat daar niet bij, want op web bestaat het niet.
Nog te testen op toestel: camera, locatie, scanner, TalkBack en de kaart Profiel met de Android-terugknop.

---

## Story_028: een korter groepsscherm

- **Datum:** gebouwd op 29 december 2026 (`ef8a6c4`), dezelfde dag achteraf beschreven uit de commit en de code
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database en pakketten:** geen wijzigingen

### Wat is er gewijzigd

| Onderdeel | Wijziging | Criterium |
| --- | --- | --- |
| `app/(app)/groepen/[id].tsx` | Kleinere titel zonder profielfoto's. Code, "Kopieer" en QR-code achter "Toevoegen", leden in een pop-up | AC1, AC3, AC4 |
| `GroupBanner.tsx` | Potlood rechts boven, alleen voor de maker en niet terwijl de keuzes open staan | AC2 |
| `PopUp.tsx` | Nieuw: een kaart boven het scherm | AC4 |
| `PhotoManager.tsx`, `profiel.tsx` | `PhotoManager` toont alleen nog de open kaart. De knop staat nu in het scherm zelf | AC2 |
| `StyledButton.tsx`, `Text.tsx`, `colors.ts` | Maat `sm` (48 hoog), `isExpanded`, tekstmaat `heading` en kleur `overlay` | AC1, AC3 tot AC5 |
| `GroupQrCode.tsx` | 200 breed in plaats van 240, met een lichte rand van 40 | AC3 |
| `AvatarStack.tsx` | Verwijderd, nergens meer gebruikt | AC1 |

### Keuzes en aandachtspunten

- **De uitnodiging en de pop-up zijn dicht als je een groep opent.** Onthouden valt buiten de scope.
- **De achtergrond van de pop-up is geen stop** voor de schermlezer of de Tab-toets, want er is ook een kruisje.
- **Bij grote letters** staat "Toevoegen" onder de titel.

### Tests

- **Nieuw:** twee tests in `group-qr.cy.ts`, voor het open- en dichtklappen en voor de pop-up (kruisje, tik ernaast en Escape).
- **Aangepast:** de tests die de code, de leden of de knop van de banner gebruiken, openen die nu eerst. `primitives.test.mjs` verwacht dat een gesloten `PhotoManager` niets toont.
- **Resultaat:** zie Story_028 in `test-results.md`.

**Open reviewpunt:** N80.

## Story_029: periode op Home en kleine verbeteringen

- **Datum:** gebouwd op 29 december 2026 (`39fbf2b`), dezelfde dag achteraf beschreven uit de commit en de code
- **Status:** gebouwd. Loïc meldde op 29 december 2026 dat alle gsm-tests in orde zijn
- **Database en pakketten:** geen wijzigingen

### Wat is er gewijzigd

| Onderdeel | Wijziging | Criterium |
| --- | --- | --- |
| `feedPeriod.ts` | Nieuw: de vijf perioden en hun begin | AC1 |
| `app/(app)/index.tsx` | Chips per periode in plaats van per groep, met een eigen tekst voor een lege periode | AC1, AC2 |
| `feedService.ts`, `homeService.ts`, `Feed.ts`, `Home.ts` | De feed kan beginnen vanaf een tijdstip (`since`). `feedGroupId` is weg | AC1, AC2 |
| `TopBeerRow.tsx` | Zonder pijl. De breedte van de kaarten blijft | AC3 |
| `FeedCard.tsx`, `RatingCard.tsx`, `details/[id].tsx` | Review zonder aanhalingstekens | AC4 |
| `Screen.tsx`, `ScrollTopButton.tsx` (nieuw) | `showScrollTop` toont de knop vanaf 400 px, op vijf schermen | AC5 |
| `src/i18n` | "(optioneel)" weg op Bier raten, en de nieuwe teksten in drie talen | AC1, AC2, AC5, AC6 |

### Keuzes en aandachtspunten

- **"Dag" is de laatste 24 uur, niet vandaag.** Elke periode telt terug vanaf nu.
- **Een andere periode maakt de feed eerst leeg.** Een laat antwoord van de vorige periode telt niet.
- **Na het posten blijft de gekozen periode staan**, want een nieuwe rating past in elke periode. Vroeger sprong Home terug naar "Alles". `useRatingToast` heeft daarom geen `onShow` meer.

### Tests

- **Nieuw:** `feedPeriod.test.ts`, vier tests in `feeds.cy.ts` (perioden, "Meer laden" en terugkeren, lege periode, knop naar boven) en één in `regression.cy.ts` (sterretjes en "(optioneel)").
- **Aangepast:** onder meer `after-post`, `top-beers-row` en `feedService.test.ts`. De tests van de pijl en van de chips per groep zijn weg of vervangen, want die onderdelen bestaan niet meer.
- **Resultaat:** zie Story_029 in `test-results.md`.

**Open reviewpunten:** N79 en N81 tot N85.

## Losse wijziging: leeg vak weg van de inlogpagina

- **Datum:** gebouwd op 29 december 2026 (`8d307c2`), dezelfde dag achteraf beschreven uit de commit en de code. Geen story
- **Gewijzigd:** `LoginHero.tsx`, het vak met "Je stamcafé", en de tekst `login.heroCafe` zijn verwijderd. In `app/login.tsx` volgt de titel nu meteen op de taalkeuze
- **Tests:** geen test gewijzigd in deze commit. Volgens `gsm-tests.md` is het vak weggehaald na het testen op een gsm
- **Open reviewpunten:** geen

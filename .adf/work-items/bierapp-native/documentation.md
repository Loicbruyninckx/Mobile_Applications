# Documentatie: bierapp-native

- **Datum:** 24 december 2026, aangevuld op 28 december 2026 voor Story_016 en Story_017, en op 29 december 2026 voor Story_018 tot Story_027
- **Versie:** 2.0.0, nog niet uitgebracht
- **Bronnen:** `test-results.md` (Eindrapport), `development-summary.md`, `story-execution-tracker.md` en `code-review.md`
- Dit is geen goedkeuring om uit te brengen. Loïc beslist.

## Waar staat wat

| Voor | Document |
| --- | --- |
| Lector en gebruiker: installeren, starten, testen, beperkingen | `README.md` |
| Gebruiker: wat is er nieuw | `CHANGELOG.md` |
| Bewijs van de tests | `test-results.md` |
| Loïc: zelf testen op een gsm | `gsm-tests.md` |

## Wat verandert er voor de gebruiker

- **Nieuw:** foto en locatie bij een rating, joinen met een QR-code, een melding zonder internet, gebruikersnaam wijzigen, account verwijderen, een privacyverklaring, een profielfoto en een groepsbanner.
- **Feedback van testers (Story_018 tot Story_027):** lange reviews ingeklapt, een feed per groep, detailschermen voor een rating, café en topper, likes, een uitleg bij de eerste keer inloggen, en naam en foto wijzigen vanuit Instellingen.
- **Op Android:** de login blijft bewaard in SecureStore. De camera en het scannen werken alleen daar.
- **De live PWA draait op `main`** en gebruikt dezelfde code als de Android-app.

## Aandachtspunten bij het uitbrengen

- **Migraties:** voer 001 tot 005 in volgorde uit. 005 vervangt de functie uit 004. Wie 004 opnieuw uitvoert, voert daarna ook 005 opnieuw uit. **Of 005 al in de database staat, is niet bekend.** Opnieuw uitvoeren kan geen kwaad.
- **Migratie 008:** uitgevoerd in Supabase, gezien op 29 december 2026. Voor een andere database: voer `008_group_banner.sql` uit vóór je deze code start of publiceert. Zonder 008 ziet alleen de maker zijn banner en kloppen de zinnen over de banner in de privacyverklaring niet.
- **Migratie 009:** uitgevoerd in Supabase, gezien op 29 december 2026. Voor een andere database: voer `009_likes.sql` uit vóór testers deze versie krijgen. Zonder 009 zijn er geen hartjes en werkt de rest, maar de uitleg noemt het hartje dan toch (N77). Het script is herhaalbaar.
- **Nieuwe build:** zonder een nieuwe Android-build zie je de feedback van testers niet op een gsm.
- **Gedeelde database:** de app en de live PWA gebruiken dezelfde database. Een databasewijziging geldt voor allebei.
- **Demo-account:** wie er "Account verwijderen" mee test, sluit de demo voor iedereen af (E3). De README waarschuwt daarvoor. Kijk voor het indienen na of de login nog werkt.
- **Versie:** 2.0.0 zit pas in de app na een nieuwe build.
- **Variabelen:** een preview-build haalt de twee Supabase-variabelen uit de omgeving `preview` op expo.dev, niet uit `.env`.

## Stand van de tests

- **Automatisch (Eindrapport, commit `3e286b1`):** alles geslaagd, met 95 unit tests in Vitest, 97 oudere tests en 139 Cypress-tests.
- **Automatisch (28 december 2026, commit `d294e5c`, op een gewone webexport):** 263 unit tests, 112 oudere tests en 265 van 268 Cypress-tests geslaagd. De 3 andere worden overgeslagen tot migratie 008 uitgevoerd is.
- **Story_018 tot Story_027:** zie de laatste secties van `test-results.md`. De likes zijn op 29 december 2026 ook in de echte database getest.
- **Op toestel:** Loïc meldde op 29 december 2026 dat alle tests uit `gsm-tests.md` in orde zijn, op een OnePlus Nord 3 5G, twee Samsungs en een Nokia (modellen niet genoteerd).
- **Gebruikerstest:** testers gebruikten de app op 28 december 2026, hun feedback is verwerkt (Story_018 tot Story_027), en op 29 december testten ze de aangepaste versie opnieuw.

## Open punten

Voor gebruikers en lezers staan ze uitgelegd in de README, bij "Bekende beperkingen".

| Punt | Wat | Voor |
| --- | --- | --- |
| E2 | Migratie 005 uitvoeren of nakijken | Loïc |
| E6 | Een limiet op grootte en type voor de bucket `photos` | Loïc |
| E4, E5, E7, E11 | `npm audit`, eigen profielrij verwijderen, groepscodes raden, scriptnaam `storybook` | Loïc beslist, allemaal klein |
| E8, E9 | Enkele ADF-documenten en opmerkingen in de tracker lopen achter | `adf-context`, `adf-architecture`, `adf-story-writer` en `adf-development` |
| N38 tot N42 | Oude veldfout in een nieuw formulier, foute titel bij een laadfout, fouten die niet voorgelezen worden, café dat verdwijnt tijdens het posten, onduidelijke tekst bij "Nieuw bier" | `adf-development`, na de build |
| `[INVULLEN: ...]` | Eén keer in de README: de link naar de Android-build | Loïc, na de build |

E3 en E10 (README) zijn met deze documentatie opgelost.

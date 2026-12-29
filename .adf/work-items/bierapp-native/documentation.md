# Documentatie: bierapp-native

- **Datum:** 24 december 2026, aangevuld op 28 december 2026 voor Story_016 en Story_017, en op 29 december 2026 voor Story_018 tot Story_029 en de inlogpagina
- **Versie:** 2.0.0. De webversie staat sinds 29 december 2026 live op `main`, de nieuwe Android-build volgt nog
- **Bronnen:** `test-results.md`, `development-summary.md`, `story-execution-tracker.md` en `code-review.md`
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
- **Korter groepsscherm (Story_028):** *Toevoegen* toont de code en de QR-code, de leden staan in een pop-up, en de maker wijzigt de banner met een potlood.
- **Home en lijsten (Story_029):** ratings per periode in plaats van per groep, een knop terug naar boven, toppers zonder pijl, reviews zonder aanhalingstekens, en bij Bier raten alleen een * bij wat verplicht is.
- **Inlogpagina (`8d307c2`, geen story):** het lege vak met "Je stamcafé" is weg.
- **Op Android:** de login blijft bewaard in SecureStore. De camera en het scannen werken alleen daar.
- **De live PWA draait op `main`** en gebruikt dezelfde code als de Android-app.

## Aandachtspunten bij het uitbrengen

- **Migraties:** voer op een nieuwe database 001 tot 009 in volgorde uit. 001 mag maar één keer, de andere zijn herhaalbaar. 005 vervangt de functie uit 004. Wie 004 opnieuw uitvoert, voert daarna ook 005 opnieuw uit. **Of 005 al in de database staat, is niet bekend.** Opnieuw uitvoeren kan geen kwaad. 006 en 007 zijn uitgevoerd. 007 herstelt oude cafés en doet niets op een nieuwe database.
- **Migratie 008:** uitgevoerd in Supabase, gezien op 29 december 2026. Voor een andere database: voer `008_group_banner.sql` uit vóór je deze code start of publiceert. Zonder 008 ziet alleen de maker zijn banner en kloppen de zinnen over de banner in de privacyverklaring niet.
- **Migratie 009:** uitgevoerd in Supabase, gezien op 29 december 2026. Voor een andere database: voer `009_likes.sql` uit vóór testers deze versie krijgen. Zonder 009 zijn er geen hartjes en werkt de rest, maar de uitleg noemt het hartje dan toch (N77). Het script is herhaalbaar.
- **Nieuwe build:** zonder een nieuwe Android-build zie je de feedback van testers niet op een gsm.
- **Gedeelde database:** de app en de live PWA gebruiken dezelfde database. Een databasewijziging geldt voor allebei.
- **Demo-account:** wie er "Account verwijderen" mee test, sluit de demo voor iedereen af (E3). De README waarschuwt daarvoor. Kijk voor het indienen na of de login nog werkt.
- **Variabelen:** een preview-build haalt de twee Supabase-variabelen uit de omgeving `preview` op expo.dev, niet uit `.env`.

## Stand van de tests

- **Automatisch (Eindrapport, commit `3e286b1`):** alles geslaagd, met 95 unit tests in Vitest, 97 oudere tests en 139 Cypress-tests.
- **Automatisch (28 december 2026, commit `d294e5c`, op een gewone webexport):** 263 unit tests, 112 oudere tests en 265 van 268 Cypress-tests geslaagd. De 3 andere wachtten toen op migratie 008.
- **Story_018 tot Story_029:** zie de secties per story in `test-results.md`. De likes zijn op 29 december 2026 ook in de echte database getest.
- **Laatste stand (29 december 2026):** 375 unit tests, 112 oudere tests en de webexport geslaagd op commit `937e7c7`. De laatste volledige Cypress-run was bij Story_029: 496 van 496. Daarna is Cypress niet opnieuw gedraaid, ook niet na de wijziging van de inlogpagina.
- **Eisen van de opdracht:** zie "De zes eisen van de opdracht" in `test-results.md`.
- **Op toestel:** Loïc meldde op 29 december 2026 dat alle tests uit `gsm-tests.md` in orde zijn, op een OnePlus Nord 3 5G, twee Samsungs en een Nokia (modellen niet genoteerd). De build en wat er per test te zien was, zijn niet genoteerd.
- **Gebruikerstest:** testers gebruikten de app op 28 december 2026, hun feedback is verwerkt (Story_018 tot Story_027), en op 29 december testten ze de aangepaste versie opnieuw.

## Open punten

Voor gebruikers en lezers staan ze uitgelegd in de README, bij "Bekende beperkingen".

| Punt | Wat | Voor |
| --- | --- | --- |
| E2 | Migratie 005 uitvoeren of nakijken | Loïc |
| E6 | Een limiet op grootte en type voor de bucket `photos` | Loïc |
| E4, E5, E7, E11 | `npm audit`, eigen profielrij verwijderen, groepscodes raden, scriptnaam `storybook` | Loïc beslist, allemaal klein |
| OQ-04 | Is `auth.audit_log_entries` gevuld in Supabase? | Loïc |
| N40 tot N42 | Laadfouten die niet voorgelezen worden, café dat verdwijnt tijdens het posten, onduidelijke tekst bij "Nieuw bier" | `adf-development`, na de build |
| N79 tot N85 | Kleine punten uit de review van Story_028 en Story_029, zie `code-review.md` | `adf-development`, na de build |
| V3 tot V6, V8 | Kleine punten uit de controle van de eisen, zie `test-results.md` | `adf-development`, na de build |
| `[INVULLEN: ...]` | Eén keer in de README: de link naar de Android-build | Loïc, na de build |

**Opgelost:** E3 en E10 (README), E8 en E9 (ADF-documenten bijgewerkt op 29 december 2026), V2 en V7 (README en dit document). N38 en N39 zijn in de code opgelost, gelezen en niet nagespeeld.

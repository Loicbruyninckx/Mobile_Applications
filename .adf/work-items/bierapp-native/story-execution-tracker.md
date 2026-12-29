# Story-tracker: bierapp-native

De volgorde van de rijen is de volgorde van uitvoering. Status: `ToDo`, `Doing` of `Done`.

| LineId | StoryId | Title | Epic | Status | Taak |
| --- | --- | --- | --- | --- | --- |
| 1 | Story_001 | Ingelogd blijven na een herstart | Basis op Android | Done | 1 |
| 2 | Story_002 | Alles zichtbaar naast notch, statusbalk en toetsenbord | Basis op Android | Done | 2 |
| 3 | Story_003 | Een foto uit de galerij bij een rating, alleen zichtbaar voor je groepen | Foto en locatie | Done | 3 |
| 4 | Story_004 | Een foto maken met de camera bij een rating | Foto en locatie | Done | 3 |
| 5 | Story_005 | Je locatie bij een foto delen of verwijderen | Foto en locatie | Done | 4 |
| 6 | Story_006 | Een groep joinen met een QR-code | Groepen | Done | 5 |
| 7 | Story_007 | Een melding zonder internet, met behoud van je formulier | Betrouwbaar op café | Done | 6a |
| 8 | Story_008 | Je gebruikersnaam aanpassen | Account en privacy | Done | 6b |
| 9 | Story_009 | Je account en foto's verwijderen | Account en privacy | Done | 6c |
| 10 | Story_010 | De privacyverklaring lezen zonder account | Account en privacy | Done | 6c |
| 11 | Story_011 | Code opruimen volgens de schoolregels | Codekwaliteit | Done | 6d |
| 12 | Story_012 | Akkoord gaan met de privacyverklaring bij het registreren | Instellingen, taal en weergave | Done | Deel 1 |
| 13 | Story_013 | Een privacyverklaring die klopt met de app | Instellingen, taal en weergave | Done | Deel 1 |
| 14 | Story_014 | Een weergave in zwart-wit kiezen in Instellingen | Instellingen, taal en weergave | Done | Deel 2 |
| 15 | Story_015 | De app in het Nederlands, Frans of Engels | Instellingen, taal en weergave | Done | Deel 3 |
| 16 | Story_016 | Een profielfoto toevoegen, vervangen en verwijderen | Foto's van jezelf en je groep | Done | Deel 4 |
| 17 | Story_017 | Een banner voor je groep | Foto's van jezelf en je groep | Done | Deel 4 |
| 18 | Story_018 | Lang commentaar inklappen | Feedback van testers | Done | Deel feedback 1 |
| 19 | Story_019 | Na het opslaan naar Home | Feedback van testers | Done | Deel feedback 1 |
| 20 | Story_020 | Zien dat er meer toppers zijn | Feedback van testers | Done | Deel feedback 1 |
| 21 | Story_022 | De feed van al mijn groepen en van één groep | Feedback van testers | Done | Deel feedback 2 |
| 22 | Story_021 | Info over het café van de hotspot | Feedback van testers | Done | Deel feedback 1 |
| 23 | Story_023 | Een rating in detail | Feedback van testers | Done | Deel feedback 2 |
| 24 | Story_024 | Wie ratete deze topper | Feedback van testers | Done | Deel feedback 2 |
| 25 | Story_025 | Een rating liken | Feedback van testers | Done | Deel feedback 3 |
| 26 | Story_026 | Uitleg bij de eerste keer inloggen | Feedback van testers | Done | Deel feedback 3 |
| 27 | Story_027 | De eisen van de opdracht | Feedback van testers | Done | Deel feedback 4 |
| 28 | Story_028 | Een korter groepsscherm | Feedback van testers | Done | Vraag van 29 december |
| 29 | Story_029 | Periode op Home en kleine verbeteringen | Feedback van testers | Done | Vraag van 29 december |

## Opmerkingen

- Story_001: gebouwd op 22 december 2026, nog te testen op toestel. Zie `development-summary.md`.
- Story_002: gebouwd op 23 december 2026, nog te testen op toestel. De lettertypes en iconen op Android zijn opgelost, maar vragen een nieuwe build. Zie `development-summary.md`.
- Story_003 en Story_004: gebouwd op 23 december 2026, nog te testen op toestel. `002_photo_privacy.sql` is uitgevoerd in Supabase. Zie `development-summary.md`.
- Story_005: gebouwd op 23 december 2026, nog te testen op toestel. `003_rating_location.sql` is uitgevoerd in Supabase, dat bewijzen de tests met de echte database. Zie `development-summary.md`.
- Story_006: gebouwd op 23 december 2026, nog te testen op toestel. Geen databasewijziging. Zie `development-summary.md`.
- Story_007: gebouwd op 23 december 2026, nog te testen op toestel. Geen databasewijziging. N22 is opgelost. Zie `development-summary.md`.
- Story_008: gebouwd op 23 december 2026, nog te testen op toestel en met de echte Supabase. Geen databasewijziging. Zie `development-summary.md`.
- Story_009: gebouwd op 23 december 2026, nog te testen met een wegwerpaccount. `004_delete_account.sql` is uitgevoerd in Supabase. **`005_delete_account_lock.sql` (review N26) is nog uit te voeren door Loïc.** N28 en N29 zijn opgelost, N27 is aanvaard. Zie `development-summary.md`.
- Story_010: gebouwd op 23 december 2026, nog te testen op toestel. Geen databasewijziging. N31 is aanvaard. Zie `development-summary.md`.
- Story_011: gebouwd op 23 december 2026, nog te testen met TalkBack op toestel. Geen databasewijziging. Punt 22 en 23 (Storybook) zijn opgelost. Zie `development-summary.md`.
- Punt 15 (leestekens in bier en café) en punt 16 (café niet bevestigd) van de volledige test: opgelost op 23 december 2026, nog te testen op toestel.
- Aanvaard door Loïc op 23 december 2026: N27, N31, en punt 5 en 8 van de Tussencontrole.
- N33, N35 en N36 (Story_007) en N34 (Story_009) uit de laatste review: opgelost op 23 december 2026, nog te testen op toestel.
- Story_008, melding na een mislukte registratie: opgelost op 28 december 2026. `006_username_taken.sql` is uitgevoerd in Supabase door Loïc, nog te testen met de echte Supabase. Zie `development-summary.md`.
- Story_012 tot Story_015: toegevoegd op 28 december 2026 op vraag van Loïc. Geen databasewijziging. Story_013 wordt opnieuw nagekeken na Story_014 en na Story_015.
- N31 is vervangen door Story_012: bij registreren blijven de velden nu wel staan. Voor Toevoegen blijft N31 aanvaard.
- Story_012 en Story_013: gebouwd op 28 december 2026, nog te testen op toestel. Geen databasewijziging. N30 is verwerkt, OQ-04 staat nog open. Zie `development-summary.md`.
- Story_014: gebouwd op 28 december 2026, nog te testen op toestel (statusbalk, grote letters, TalkBack, QR-code scannen). Geen databasewijziging. De privacytekst (Story_013, AC5) is aangevuld. Zie `development-summary.md`.
- Story_015: gebouwd op 28 december 2026, nog te testen op toestel met een **nieuwe Android-build** (`expo-localization` is native). Geen databasewijziging. Loïc leest de Franse en Engelse teksten nog na. Zie `development-summary.md`.
- Story_013: na Story_015 opnieuw vergeleken met de code. De taalkeuze is toegevoegd en de tekst is er in drie talen.
- Story_016 en Story_017: gebouwd op 28 december 2026, nog te testen op toestel. **`008_group_banner.sql` is nog uit te voeren door Loïc in Supabase**, vóór hij deze code start of publiceert. Tot dan slaan drie tests in `photo-banner-database.cy.ts` zichzelf over. N63 tot N67 uit de review zijn opgelost. Zie `development-summary.md`.
- Story_013: na Story_016 en Story_017 opnieuw vergeleken met de code. De zinnen over de banner kloppen pas na 008.
- Story_018 tot Story_027: toegevoegd op 28 december 2026 op vraag van Loïc, branch `feedback-testers`. Story_022 komt vóór Story_021, want het caféscherm gebruikt dezelfde lijst. Story_025 brengt `009_likes.sql` mee, die Loïc zelf uitvoert. Story_013 wordt opnieuw nagekeken na Story_025 en Story_026.
- Story_018 tot Story_022: gebouwd op 28 december 2026, nog na te kijken door `adf-code-reviewer` en te testen op toestel (Android-terugknop, grote letters, TalkBack). Geen databasewijziging. Zie `development-summary.md`.
- Story_023 en Story_024: gebouwd op 28 december 2026, met de reviewpunten N68 tot N70. Nog na te kijken door `adf-code-reviewer` en te testen op toestel (Android-terugknop, TalkBack). Geen databasewijziging.
- Story_025 en Story_026: gebouwd op 28 december 2026, met de reviewpunten N72 tot N74. Loïc voert `009_likes.sql` nog zelf uit. Tot dan staan er geen hartjes, en slaan 5 tests in `likes-database.cy.ts` zichzelf over. Nog na te kijken door `adf-code-reviewer` en te testen op toestel.
- Story_027: de code is gebouwd op 28 december 2026, met de reviewpunten N75 en N76. De README (AC1 en AC2) is voor `adf-documenter`. Nog na te kijken door `adf-code-reviewer` en te testen op toestel.
- Story_018 tot Story_027: nagekeken en automatisch getest op 29 december 2026, N68 tot N78 zijn afgehandeld. Ze blijven op `Doing` tot de gsm-tests 96 tot 108 gedaan zijn, en Story_025 ook tot `009_likes.sql` uitgevoerd is.
- Story_028: gebouwd en automatisch getest op 29 december 2026, niet nagekeken door `adf-code-reviewer`. Blijft op `Doing` tot de gsm-tests 109 tot 111 gedaan zijn.
- `008_group_banner.sql` en `009_likes.sql`: uitgevoerd in Supabase, gezien op 29 december 2026. De oudere opmerkingen hierboven die zeggen dat dit nog moet, gelden niet meer.
- Story_029: gebouwd en automatisch getest op 29 december 2026, niet nagekeken door `adf-code-reviewer`. Blijft op `Doing` tot de gsm-tests 112 en 113 gedaan zijn.
- **Alle stories op `Done` op 29 december 2026.** Reden: Loïc meldde die dag dat alle gsm-tests uitgevoerd en in orde zijn. De oudere opmerkingen hierboven over `Doing` en "nog te testen op toestel" gelden niet meer. Story_028 en Story_029 zijn niet nagekeken door `adf-code-reviewer`. Of `005_delete_account_lock.sql` (Story_009) in Supabase staat, is niet bevestigd.

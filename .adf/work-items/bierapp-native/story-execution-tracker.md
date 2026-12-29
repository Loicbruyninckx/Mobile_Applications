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

Samengevat op 29 december 2026. De eerdere opmerkingen staan in de git-geschiedenis, de details per story in `development-summary.md`.

**Status**

- **Alle stories op `Done` op 29 december 2026.** Reden: Loïc meldde die dag dat alle gsm-tests uitgevoerd en in orde zijn.
- Story_018 tot Story_027 zijn op 29 december 2026 nagekeken en automatisch getest. N68 tot N78 zijn afgehandeld.
- Story_028 en Story_029 zijn op 29 december 2026 automatisch getest.
- Story_028 en Story_029 zijn achteraf nagekeken door `adf-code-reviewer` op 29 december 2026: geslaagd met opmerkingen, 8 kleine punten, waarvan 7 open (N79 tot N85).

**Gebouwd**

| Datum | Stories |
| --- | --- |
| 22 december 2026 | Story_001 |
| 23 december 2026 | Story_002 tot Story_011 |
| 28 december 2026 | Story_012 tot Story_027. Ook de juiste melding na een mislukte registratie (Story_008). De README van Story_027 volgde op 29 december |
| 29 december 2026 | Story_028 en Story_029 |

- Story_012 tot Story_027 zijn toegevoegd op vraag van Loïc op 28 december 2026, Story_028 en Story_029 op 29 december 2026.
- Story_022 komt vóór Story_021, want het caféscherm gebruikt dezelfde lijst.
- Story_015 vraagt een Android-build die de talen al bevat, want `expo-localization` is native.

**Migraties in Supabase**

| Migratie | Story | Stand |
| --- | --- | --- |
| `002_photo_privacy.sql` | Story_003 | Uitgevoerd |
| `003_rating_location.sql` | Story_005 | Uitgevoerd |
| `004_delete_account.sql` | Story_009 | Uitgevoerd |
| `005_delete_account_lock.sql` (review N26) | Story_009 | **Niet bevestigd** |
| `006_username_taken.sql` | Story_008 | Uitgevoerd |
| `007_fix_cafe_cities.sql` | Geen story, herstelt de stad van 18 cafés | Uitgevoerd |
| `008_group_banner.sql` | Story_017 | Uitgevoerd, gezien op 29 december 2026 |
| `009_likes.sql` | Story_025 | Uitgevoerd, gezien op 29 december 2026 |

**Aanvaard door Loïc op 23 december 2026**

- N27: een foto die tijdens het verwijderen van je account nog geüpload wordt, kan achterblijven.
- N31: de privacyverklaring openen wist een half ingevuld formulier. Sinds Story_012 geldt dit alleen nog voor Toevoegen.
- T1 (Story_003): wie een groep verlaat, kan een foto die hij al gedownload had nog even ophalen.
- Punt 5 van de Tussencontrole: `expo-keep-awake` ontbreekt.
- Punt 8 van de Tussencontrole (ook N3): het manifest vraagt opslagtoestemmingen en `SYSTEM_ALERT_WINDOW`.

**Nog open, blokkeert niet**

- `005_delete_account_lock.sql`: Loïc kijkt na of het script uitgevoerd is. Opnieuw uitvoeren mag.
- OQ-04 (Story_013): is `auth.audit_log_entries` gevuld in Supabase?
- Story_015: de Franse en Engelse teksten zijn nog niet nagelezen door iemand die de taal goed kent.

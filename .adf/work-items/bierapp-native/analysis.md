# Analyse: bierapp-native

- **Datum:** 22 december 2026, aangevuld op 29 december 2026
- **Status:** hoofdstuk 1 tot 8 (R1 tot R10) goedgekeurd door Loïc op 22 december 2026. Ze beschrijven de stand van die dag. Op 29 december 2026 is daarin alleen de status van OQ-01 tot OQ-03 en van het risico over iOS bijgewerkt
- **Aanvulling:** hoofdstuk 9 (Story_012 tot Story_029) is geschreven op 29 december 2026, **na de bouw**, en is niet apart goedgekeurd
- **Template:** `analysis_template_v1.0.md`. Weggelaten omdat ze hier niets toevoegen: naamgeving, business events, audit, capaciteit, observability en het volledige domeinmodel (dat staat in `.adf/project-context.md`).

## 1. Doel en scope

### Doel

De bestaande PWA uitbreiden tot een native Android-app die een student op café vlot en veilig gebruikt. De app voegt toe wat een gsm goed kan (camera, locatie, QR-code) en geeft de gebruiker controle over zijn eigen gegevens.

### In scope

De tien requirements van Loïc. De nummers R1 tot R10 volgen zijn lijst.

| ID | Requirement |
| --- | --- |
| R1 | De login blijft na een herstart veilig bewaard op het toestel, in secure storage |
| R2 | Niets valt onder de notch, statusbalk of het toetsenbord |
| R3 | Een foto maken of kiezen bij een rating, alleen zichtbaar voor de eigenaar en de leden van de gekozen groepen |
| R4 | Bij een foto één keer de locatie ophalen, na toestemming. De gebruiker kan ze verwijderen. Zonder foto geen locatie |
| R5 | Een groep joinen door een QR-code te scannen. De code intypen blijft mogelijk |
| R6 | Een melding zonder internet. Een ingevuld formulier gaat niet verloren |
| R7 | De gebruikersnaam aanpassen (3 tot 30 tekens, uniek) |
| R8 | Account en foto's verwijderen, na bevestiging. Een groep met andere leden blijft bestaan |
| R9 | Een privacyverklaring, ook te lezen zonder account |
| R10 | De PWA blijft werken. Camera en QR-scannen zijn alleen nodig op Android |

### Buiten scope

- Pushmeldingen
- Publicatie in de stores
- Offline ratings synchroniseren
- E-mail of wachtwoord wijzigen
- Een iOS-versie
- Een locatie verwijderen nadat de rating gepost is (B1)
- Een formulier bewaren nadat de app afgesloten is (B2)

### Actoren

| Actor | Rol |
| --- | --- |
| Bezoeker | Niet ingelogd. Kan registreren, inloggen en de privacyverklaring lezen |
| Gebruiker | Ingelogd. Beheert zijn eigen ratings, foto's en account |
| Groepslid | Gebruiker die ziet wat met zijn groep gedeeld is |
| Maker | Groepslid dat de groep aanmaakte of ze overnam (R8) |

### Randvoorwaarden

- De schoolregels in `CLAUDE.md` gelden, ook voor elke uitbreiding.
- Deadline: 31 december 2026. Eén ontwikkelaar.
- De PWA en de native app delen één database. Een databasewijziging mag de live PWA niet breken, en bestaande ratings zonder foto of locatie blijven geldig.
- Loïc voert databasewijzigingen zelf uit in Supabase.

### Afhankelijkheden

- Supabase voor login, gegevens en foto's.
- Een Android-toestel met camera en locatie, en de toestemming van de gebruiker.
- Een Android-build met de nodige toestemmingen, die er nog niet is.

## 2. Bestaande features (achteraf beschreven)

Deze features bestonden al voor deze analyse. Ze zijn **achteraf beschreven** op basis van de code. Het zijn geen nieuwe requirements, maar ze moeten blijven werken (R10).

| ID | Feature | Wat ze nu doet |
| --- | --- | --- |
| F1 | Account | Registreren met e-mail, wachtwoord en gebruikersnaam (3 tot 30 tekens, uniek zonder hoofdlettergevoeligheid). Inloggen en uitloggen. Op native is de gebruiker na een herstart nog uitgelogd |
| F2 | Bier raten | Een bier zoeken of toevoegen, een score van 1 tot 5, optioneel een review (maximaal 500 tekens) en een café. Alle groepen staan standaard aan om mee te delen. Zonder groep ziet alleen de gebruiker de rating |
| F3 | Mijn ratings | De eigen ratings, gesorteerd op score of datum, met een zoekveld. Wijzigen of verwijderen kan niet |
| F4 | Groepen | Een groep maken, joinen met een code van 6 tekens, de leden bekijken en de code kopiëren. Er is geen scherm om een groep te verlaten |
| F5 | Groepsfeed | Home toont de recentste ratings uit de groepen (maximaal 50) met een groepsfilter, actieve vrienden, de week in cijfers, toppers en het populairste café |
| F6 | PWA | Installeerbaar en opent offline. Gegevens uit de database worden niet offline bewaard |

## 3. Functionele capabilities

Details die niet letterlijk in de tien requirements staan, hebben hun bron erbij. "Taak" verwijst naar de bestanden van Loïc in `docs/taken` (alleen lokaal).

### CAP-01 Ingelogd blijven (R1)

**Verloop:** de gebruiker logt in, sluit de app volledig af en opent ze opnieuw. Hij is nog ingelogd.

- BR-01: Op Android staat de login alleen in secure storage, niet in gewone, onversleutelde opslag.
- BR-02: Na uitloggen of het verwijderen van het account staat er geen login meer op het toestel.
- BR-03: Op web verandert het huidige gedrag niet (taak 1).
- AF-01: Is de bewaarde login onvolledig of ongeldig, dan ziet de gebruiker het loginscherm en crasht de app niet.

### CAP-02 Alles zichtbaar op het scherm (R2)

- BR-04: Op elk scherm blijven tekst en knoppen buiten de statusbalk, de notch en de navigatiebalk van Android.
- BR-05: Is het toetsenbord open, dan blijven het actieve invoerveld en de knop "Post rating" bereikbaar.
- BR-06: De webversie krijgt geen extra lege ruimte (taak 2).

### CAP-03 Foto bij een rating (R3)

**Verloop:**

1. De gebruiker maakt een foto of kiest er een uit zijn galerij.
2. Hij ziet een voorbeeld en kan de foto weer verwijderen.
3. Hij post de rating. De foto verschijnt in Mijn ratings en in de feed van de gekozen groepen.

- BR-07: Een foto is optioneel. Er is hoogstens één foto per rating.
- BR-08: Alleen de eigenaar en de leden van de gekozen groepen kunnen de foto openen. Een andere ingelogde gebruiker kan dat niet, ook niet met de bestandsnaam.
- BR-09: Is de rating met geen enkele groep gedeeld, dan ziet alleen de eigenaar de foto.
- BR-10: Een gebruiker kan alleen foto's toevoegen of verwijderen die van hemzelf zijn.
- BR-11: Toestemming wordt pas gevraagd als de gebruiker een foto wil maken of kiezen (taak 3).
- BR-12: Verborgen locatiegegevens in het fotobestand worden niet mee opgeslagen (taak 3).
- AF-02: Weigert de gebruiker toestemming, dan krijgt hij uitleg en kan hij raten zonder foto.
- AF-03: Annuleert hij het maken of kiezen, dan verandert er niets en verschijnt er geen fout.
- AF-04: Mislukt het uploaden, dan wordt de rating niet opgeslagen, verschijnt er een fout en blijft het formulier ingevuld.
- AF-05: Mislukt het opslaan van de rating na de upload, dan blijft er geen losse foto achter.

**Nu:** elke ingelogde gebruiker mag alle foto's lezen. BR-08 moet dus in orde zijn **voordat** gebruikers foto's kunnen uploaden.

### CAP-04 Locatie bij een foto (R4)

**Verloop:**

1. De gebruiker voegt een foto toe.
2. De app legt uit dat de groep ziet waar hij is, en vraagt toestemming.
3. De app haalt één keer de locatie op en toont in het formulier dat ze erbij zit.
4. De gebruiker behoudt de locatie of verwijdert ze, en post de rating.

- BR-13: De locatie wordt één keer per toegevoegde foto opgehaald, alleen terwijl de app open is. Nooit op de achtergrond.
- BR-14: Zonder foto wordt er geen locatie bewaard. Verdwijnt de foto uit het formulier, dan verdwijnt ook de locatie.
- BR-15: De gebruiker kan de locatie in het formulier verwijderen en de foto behouden. Na het posten kan dat niet meer (B1).
- BR-16: De locatie is alleen zichtbaar voor wie de rating mag zien.
- BR-17: Bij een rating met locatie staat een plaatsnaam als die gevonden is, met een knop om de plek op een kaart te openen (taak 4).
- AF-06: Bij weigering, uitgeschakelde gps of een time-out gaat de gebruiker verder zonder locatie. De foto blijft.
- AF-07: Is er geen plaatsnaam gevonden, dan worden alleen de coördinaten bewaard (taak 4).

### CAP-05 Groep joinen met een QR-code (R5)

**Verloop:**

1. Een groepslid toont de QR-code op het groepsdetail.
2. De andere gebruiker opent de scanner bij Groepen en scant de code.
3. De app toont de herkende code en vraagt bevestiging (taak 5).
4. Hij wordt lid en krijgt dezelfde melding als bij het intypen.

- BR-18: Een groepslid kan de QR-code van zijn groep tonen, op Android en op web.
- BR-19: De app aanvaardt alleen QR-codes van Bierapp. Een andere QR-code voegt nooit iemand toe aan een groep.
- BR-20: Eén scan leidt tot hoogstens één poging om te joinen.
- BR-21: De code intypen blijft altijd mogelijk, op Android en op web.
- BR-22: De scanknop staat alleen in de Android-app.
- AF-08: Bij een vreemde QR-code of een onbekende groepscode krijgt de gebruiker een duidelijke melding.
- AF-09: Is hij al lid, dan meldt de app dat en verandert er niets.
- AF-10: Weigert hij de camera, dan krijgt hij uitleg en kan hij de code intypen.

### CAP-06 Werken zonder internet (R6)

- BR-23: Zonder internet toont elk scherm een melding, ook het loginscherm. Ze blokkeert de app niet en verdwijnt als de verbinding terug is.
- BR-24: Mislukt posten door een ontbrekende verbinding, dan blijft alles in het formulier staan, ook de foto en de locatie. De gebruiker probeert zelf opnieuw.
- BR-25: Dit geldt zolang de app open is (B2). Er wordt niets later automatisch verstuurd.
- BR-26: Is de verbinding terug, dan laden Home, Mijn ratings en Groepen opnieuw (taak 6a).
- AF-11: Is de status van de verbinding nog onbekend bij het opstarten, dan verschijnt er geen melding (taak 6a).

### CAP-07 Gebruikersnaam aanpassen (R7)

**Verloop:** de gebruiker kiest op Profiel om zijn naam te wijzigen, past ze aan en slaat op. De nieuwe naam is meteen zichtbaar op Profiel en Home, en voor groepsleden zodra hun gegevens opnieuw laden.

- BR-27: De naam heeft 3 tot 30 tekens, zonder spaties vooraan en achteraan mee te tellen.
- BR-28: De naam is uniek. "Loic" en "loic" gelden als dezelfde naam.
- BR-29: Een gebruiker kan alleen zijn eigen naam wijzigen.
- AF-12: Bij een ongeldige of bezette naam blijft de oude naam gelden en zegt de melding wat er mis is.
- AF-13: Bij annuleren verandert er niets.

### CAP-08 Account verwijderen (R8)

**Verloop:**

1. De gebruiker kiest op Profiel "Account verwijderen".
2. De app legt uit wat verdwijnt en vraagt om VERWIJDER te typen (taak 6c).
3. De foto's, de ratings en het account worden verwijderd.
4. De gebruiker is uitgelogd en ziet het loginscherm.

- BR-30: Zonder bevestiging wordt er niets verwijderd.
- BR-31: Een gebruiker kan alleen zijn eigen account verwijderen.
- BR-32: Alle foto's, ratings met review en locatie, en lidmaatschappen van de gebruiker verdwijnen, ook uit de feed van zijn groepen (taak 6c).
- BR-33: Heeft een groep van de maker nog andere leden, dan blijft ze bestaan. Het lid dat er het langst in zit, wordt de nieuwe maker.
- BR-34: Een groep zonder andere leden verdwijnt (taak 6c).
- BR-35: Bieren en cafés die de gebruiker toevoegde, blijven bestaan zonder verwijzing naar hem (bestaand gedrag van de database).
- AF-14: Mislukt het verwijderen van de foto's, dan blijft het account bestaan, ziet de gebruiker een fout en kan hij opnieuw proberen (taak 6c).

**Nu:** verdwijnt de maker, dan verdwijnt de groep voor iedereen. Dat is in strijd met BR-33 en moet eerst opgelost worden.

### CAP-09 Privacyverklaring (R9)

- BR-36: De verklaring is te lezen zonder account, vanaf het registreren en vanaf Profiel (plaats van de links: taak 6c).
- BR-37: Ze beschrijft in het Nederlands alleen wat de app echt doet: welke gegevens, wie ze ziet, hoe lang ze bewaard worden, wie ze verwerkt en hoe je ze verwijdert.
- BR-38: Ze vermeldt dat een locatie na het posten alleen verdwijnt door het account te verwijderen (B1), en dat toegevoegde bieren en cafés blijven bestaan (BR-35).

### CAP-10 De PWA blijft werken (R10)

- BR-39: Alle features uit hoofdstuk 2 blijven werken op web.
- BR-40: Een functie die op web niet beschikbaar is, wordt daar niet getoond of faalt zonder de rest te storen.

| Functie | Android | Web |
| --- | --- | --- |
| Foto maken met de camera | Ja | Niet nodig |
| Foto kiezen | Ja | Ja (taak 3) |
| Locatie | Ja | Als de browser het toelaat (taak 4) |
| QR-code tonen | Ja | Ja |
| QR-code scannen | Ja | Niet nodig |
| Code intypen | Ja | Ja |
| Melding zonder internet, gebruikersnaam, account verwijderen, privacyverklaring | Ja | Ja |

## 4. Fouten en kwaliteit

- Foutmeldingen zijn in het Nederlands en zeggen wat de gebruiker kan doen.
- Ongeldige invoer wijzigt niets aan de bewaarde gegevens.
- Bestaand gedrag: mislukt alleen het delen met groepen, dan blijft de rating bewaard en meldt de app dat. De foto en locatie blijven dan bij die rating, alleen zichtbaar voor de eigenaar.

| ID | Eis | Controle |
| --- | --- | --- |
| NFR-01 | Knoppen zijn minstens 48 hoog. Alles wat klikbaar is, heeft een label en rol voor schermlezers | Nakijken per nieuw scherm |
| NFR-02 | Een buitenstaander kan een foto of locatie niet lezen | Test met drie accounts: eigenaar, groepslid, buitenstaander |
| NFR-03 | Een geweigerde toestemming blokkeert het raten of joinen nooit | Test met camera, foto's en locatie geweigerd |
| NFR-04 | Geen nieuwe typefouten en een geslaagde webbuild | `npx tsc --noEmit` en `npx expo export -p web` |

## 5. Gevoelige gegevens

| Gegeven | Wie ziet het | Verdwijnt |
| --- | --- | --- |
| Login | Alleen het eigen toestel | Bij uitloggen of account verwijderen |
| E-mailadres | Alleen de gebruiker zelf | Bij account verwijderen |
| Gebruikersnaam | De gebruiker en zijn groepsgenoten | Bij account verwijderen |
| Rating, foto en locatie | De eigenaar en de leden van de gekozen groepen | Bij account verwijderen |

## 6. Risico's

| Risico | Gevolg | Aanpak |
| --- | --- | --- |
| Weinig tijd tot 31 december | Niet alles raakt af | Loïc beslist wat eventueel wegvalt |
| Gedeelde database | Een fout raakt de live PWA | Wijzigingen zijn een aanvulling en worden ook op web getest |
| Foto's zijn nu te ruim leesbaar | Privacylek | BR-08 komt vóór het uploaden |
| Account verwijderen is definitief | Verlies van echte gegevens | Alleen testen met een wegwerpaccount |
| Geen automatische native tests | Fouten op Android vallen laat op | Handmatig testen op een toestel |
| Het stappenplan vermeldt "Both iOS and Android" als vereiste van school | Alleen Android kan te weinig zijn. **Vervallen op 29 december 2026:** volgens Loïc is alleen Android verplicht | OQ-03 |

## 7. Beslissingen en open vragen

| ID | Vraag | Status | Antwoord | Eigenaar |
| --- | --- | --- | --- | --- |
| B1 | Kan je een locatie ook na het posten verwijderen? | Beslist op 22 december 2026 | Nee, alleen in het formulier vóór het posten | Loïc |
| B2 | Blijft een formulier bewaard als de app afgesloten wordt? | Beslist op 22 december 2026 | Nee, alleen zolang de app open is | Loïc |
| OQ-01 | In welke regio staan de gegevens bij Supabase? Nodig voor R9 | Beslist op 22 december 2026 | `eu-central-1` (Frankfurt), nagekeken door Loïc. Bron: 9.5 | Loïc |
| OQ-02 | Welk contactadres komt in de privacyverklaring? | Beslist op 22 december 2026 | Het e-mailadres van Loïc. Bron: 9.5 | Loïc |
| OQ-03 | Aanvaardt de lector een app die alleen voor Android is? | Beslist op 22 december 2026 | Alleen Android is goed. Volgens Loïc (29 december 2026) is ook alleen Android verplicht. Bron: 9.5 | Loïc |

## 8. Traceerbaarheid

De kolom "Taak" volgt de nummers die Loïc aan de stories geeft. Architectuur en tests worden later aangevuld door die rollen.

| Requirement | Capability | Regels | Taak |
| --- | --- | --- | --- |
| R1 | CAP-01 | BR-01 tot BR-03 | 1 |
| R2 | CAP-02 | BR-04 tot BR-06 | 2 |
| R3 | CAP-03 | BR-07 tot BR-12 | 3 |
| R4 | CAP-04 | BR-13 tot BR-17 | 4 |
| R5 | CAP-05 | BR-18 tot BR-22 | 5 |
| R6 | CAP-06 | BR-23 tot BR-26 | 6a |
| R7 | CAP-07 | BR-27 tot BR-29 | 6b |
| R8 | CAP-08 | BR-30 tot BR-35 | 6c |
| R9 | CAP-09 | BR-36 tot BR-38 | 6c |
| R10 | CAP-10 | BR-39 en BR-40 | Alle taken |

## 9. Aanvulling: Story_012 tot Story_029 (29 december 2026)

Dit hoofdstuk is geschreven op 29 december 2026, toen alles al gebouwd was. Loïc vroeg deze uitbreidingen op 28 en 29 december rechtstreeks aan, en ze gingen toen meteen naar de stories. De analyse is dus overgeslagen en hier **achteraf beschreven**, op basis van `stories.md`, de git-geschiedenis en de code.

De nummers E1 tot E5 en BR-41 tot BR-90 komen uit `stories.md`. De volledige regels en acceptatiecriteria staan daar.

### 9.1 Requirements

| ID | Gevraagd op | Requirement | Regels | Stories |
| --- | --- | --- | --- | --- |
| E1 | 28 december | Bij het registreren bewust akkoord gaan met een privacyverklaring die klopt met de app | BR-41 tot BR-47 | Story_012, Story_013 |
| E2 | 28 december | Een scherm Instellingen met drie weergaven: Normaal, Zwart op wit en Wit op zwart | BR-48 tot BR-53 | Story_014 |
| E3 | 28 december | De app in het Nederlands, Frans of Engels | BR-54 tot BR-59 | Story_015 |
| E4 | 28 december | Een profielfoto, en een banner die alleen de maker van de groep beheert | BR-60 tot BR-68 | Story_016, Story_017 |
| E5 | 28 december | Feedback van testers, lijsten en Home: lange reviews inklappen, na het posten naar Home, zien dat er meer toppers zijn | BR-69 tot BR-73 | Story_018 tot Story_020 |
| E5 | 28 december | Feedback van testers, doorklikken: een café, een rating en een topper openen, en feeds per 20 ratings | BR-74 tot BR-82 | Story_021 tot Story_024 |
| E5 | 28 december | Een rating liken en zien wie dat deed | BR-83 tot BR-87 | Story_025 |
| E5 | 28 december | Een korte uitleg bij de eerste keer inloggen | BR-88, BR-89 | Story_026 |
| E5 | 28 december | De eisen van de opdracht: een volledige README, `.adf` en agents in git, naam en foto wijzigen vanuit Instellingen | BR-90 | Story_027 |
| E5 | 29 december | Een korter groepsscherm: uitnodigen achter een knop, leden in een pop-up, banner wijzigen met een potlood | Geen aparte regel | Story_028 (commit ef8a6c4) |
| E5 | 29 december | Op Home kiezen van hoelang geleden je ratings ziet, een knop terug naar boven en kleine verbeteringen | Geen aparte regel | Story_029 (commit 39fbf2b) |

Buiten scope bleven onder meer: meldingen bij een like, een rating wijzigen of verwijderen, andere talen, en weergave of taal bewaren in het account. De volledige lijst staat per story.

### 9.2 Wat hierdoor verandert aan de oorspronkelijke analyse

Hoofdstuk 1 tot 8 zijn hiervoor niet herschreven. Waar ze botsen met deze tabel, geldt deze tabel.

| Oorspronkelijk | Nu | Bron |
| --- | --- | --- |
| BR-37 en hoofdstuk 4: verklaring en foutmeldingen in het Nederlands | In het Nederlands, Frans en Engels | BR-56, B4 in `stories.md` |
| CAP-08: VERWIJDER typen om je account te wissen | Het woord dat het scherm vraagt, per taal | BR-58 |
| CAP-07: naam wijzigen op Profiel | Ook te openen vanuit Instellingen | Story_027 |
| F3: Mijn ratings in één lijst | Per 20 ratings, met "Meer laden" | Story_022 |
| F5: hoogstens 50 ratings en een groepsfilter op Home | Per 20 ratings van al je groepen, met een keuze per periode. De feed van één groep staat op het groepsscherm | Story_022, Story_029 |
| CAP-05: de QR-code staat op het groepsdetail | Ze klapt daar open met de knop "Toevoegen" | Story_028 |

Ook binnen de aanvulling verving Story_029 iets: de pijl uit BR-73 en de filterchips per groep uit Story_022 (AC1) zijn weg.

### 9.3 Extra gevoelige gegevens

Dit vult hoofdstuk 5 aan.

| Gegeven | Wie ziet het | Verdwijnt |
| --- | --- | --- |
| Profielfoto | De gebruiker en zijn groepsgenoten | Bij verwijderen of vervangen, of bij account verwijderen |
| Banner van een groep | De leden van die groep | Bij verwijderen of vervangen, of als de maker zijn account verwijdert |
| Like | Wie de rating mag zien. Buiten je groepen staat er "Onbekend" | Bij weghalen, of met de rating of het account |
| Dat je de uitleg zag | Staat bij het account in Supabase | Bij account verwijderen |
| Weergave en taal | Alleen het eigen toestel | Blijven staan, ook na uitloggen of account verwijderen |

### 9.4 Afhankelijkheden

- `008_group_banner.sql` en `009_likes.sql`, volgens de tracker uitgevoerd in Supabase.
- Een nieuwe Android-build: `expo-localization` bevat native code (Story_015).

### 9.5 Open vragen nagekeken op 29 december 2026

| ID | Stand | Bron |
| --- | --- | --- |
| OQ-01 | Beslist door Loïc op 22 december 2026 | `stories.md`, Story_010 en de tabel onderaan (commit 9fb010d). De privacytekst noemt Frankfurt |
| OQ-02 | Beslist door Loïc op 22 december 2026 | `design.md`, de regel "Beslist: OQ-02" (commit 4ac33bc). Het adres staat in `app/privacy.tsx` |
| OQ-03 | Beslist door Loïc op 22 december 2026 | `stories.md`, de tabel onderaan (commit 9fb010d). Op 29 december 2026 meldde Loïc dat alleen Android verplicht is. Het risico in hoofdstuk 6 is dus vervallen |
| OQ-04 | **Open**, blokkeert niet | Is `auth.audit_log_entries` gevuld in Supabase? Vraag uit Story_013. Loïc kan dit nakijken. Tot dan zegt de privacytekst "kunnen" (BR-47) |

De beslissingen B3 tot B10 staan in `stories.md`. `005_delete_account_lock.sql` (Story_009) is uitgevoerd door Loïc op 29 december 2026.

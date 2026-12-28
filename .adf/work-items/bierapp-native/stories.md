# Stories: bierapp-native

- **Datum:** 22 december 2026
- **Status:** lijst goedgekeurd door Loïc op 22 december 2026. Story_012 tot Story_017 toegevoegd op zijn vraag op 28 december 2026
- **Basis:** `analysis.md`, `.adf/architecture/architecture.md` en ADR001 tot ADR006
- **Levering:** alles hoort bij opdracht 2, deadline 31 december 2026. Er is geen verdere indeling in releases.
- **Status per story:** `story-execution-tracker.md`

## Overzicht

| Story | Taak | Titel | Afhankelijk van |
| --- | --- | --- | --- |
| Story_001 | 1 | Ingelogd blijven na een herstart | None |
| Story_002 | 2 | Alles zichtbaar naast notch, statusbalk en toetsenbord | Story_001 |
| Story_003 | 3 | Een foto uit de galerij bij een rating, alleen zichtbaar voor je groepen | Story_001 |
| Story_004 | 3 | Een foto maken met de camera bij een rating | Story_003 |
| Story_005 | 4 | Je locatie bij een foto delen of verwijderen | Story_003 |
| Story_006 | 5 | Een groep joinen met een QR-code | Story_001 |
| Story_007 | 6a | Een melding zonder internet, met behoud van je formulier | Story_001, Story_003, Story_005 |
| Story_008 | 6b | Je gebruikersnaam aanpassen | None |
| Story_009 | 6c | Je account en foto's verwijderen | Story_001, Story_003 |
| Story_010 | 6c | De privacyverklaring lezen zonder account | Story_003, Story_005, Story_009 |
| Story_011 | 6d | Code opruimen volgens de schoolregels | None |
| Story_012 | Deel 1 | Akkoord gaan met de privacyverklaring bij het registreren | Story_010 |
| Story_013 | Deel 1 | Een privacyverklaring die klopt met de app | Story_010, Story_012 |
| Story_014 | Deel 2 | Een weergave in zwart-wit kiezen in Instellingen | None |
| Story_015 | Deel 3 | De app in het Nederlands, Frans of Engels | Story_012, Story_013, Story_014 |
| Story_016 | Deel 4 | Een profielfoto toevoegen, vervangen en verwijderen | Story_003, Story_009, Story_014, Story_015 |
| Story_017 | Deel 4 | Een banner voor je groep | Story_016 |

## Geldt voor elke story

Deze criteria (DoD) horen bij de acceptatiecriteria van elke story en worden daar niet herhaald.

- **DoD-1:** de bestaande features F1 tot F6 blijven werken op web. Wat op web niet bestaat, wordt daar niet getoond (R10, BR-39, BR-40).
- **DoD-2:** `npx tsc --noEmit` geeft geen nieuwe fouten en `npx expo export -p web` slaagt (NFR-04).
- **DoD-3:** nieuwe knoppen zijn minstens 48 hoog. Alles wat klikbaar is, heeft een `accessibilityLabel` en `accessibilityRole` (NFR-01).
- **DoD-4:** alle teksten en foutmeldingen zijn in het Nederlands en zeggen wat de gebruiker kan doen. Vanaf Story_015 zijn ze er ook in het Frans en het Engels.
- **DoD-5:** de schoolregels in `CLAUDE.md` en de grenzen in hoofdstuk 3 van `architecture.md` zijn gevolgd.
- **DoD-6:** tokens, foto-URL's en coördinaten komen niet in logs.

---

## Epic: Basis op Android

- **Doel:** de app is op een Android-gsm te installeren en vlot te gebruiken.
- **Scope:** Android-build, ingelogd blijven, veilige zones en toetsenbord. Geen iOS en geen publicatie in de stores.
- **Bron:** R1, R2
- **Stories:** Story_001, Story_002

### Story_001: Ingelogd blijven na een herstart

- **Taak:** 1
- **Layer tags:** Front-End, Security, Integration
- **Afhankelijk van:** None
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik ingelogd blijven nadat ik de app volledig afsluit, zodat ik op café meteen kan raten.

**Op te leveren**

- Een Android development build is mogelijk: pakketten, `android.package`, toestemmingen met Nederlandse uitleg, en een `.apk` via het profiel `preview`.
- De sessie wordt op Android veilig bewaard en hersteld volgens ADR001.

**Regels**

- BR-01: op Android staat de login alleen in secure storage, nooit in AsyncStorage.
- BR-02: na uitloggen staat er geen login meer op het toestel.
- BR-03: op web verandert het gedrag niet.
- Geen toestemming voor microfoon of locatie op de achtergrond.

**Acceptatiecriteria**

- AC1: Gegeven een ingelogde gebruiker op Android, als hij de app volledig afsluit en opnieuw opent met internet, dan is hij nog ingelogd.
- AC2: Gegeven een sessie die groter is dan 2048 bytes, als ze bewaard en opnieuw gelezen wordt, dan is ze identiek.
- AC3: Gegeven een bewaarde sessie waarvan een deel ontbreekt, als de app start, dan ziet de gebruiker het loginscherm en crasht de app niet.
- AC4: Gegeven een gebruiker die uitlogt, als hij de app opnieuw opent, dan ziet hij het loginscherm en zijn alle delen van de sessie gewist.
- AC5: Gegeven een verlopen token en geen internet bij het starten, als de verbinding terug is en Supabase de sessie vernieuwt, dan is de gebruiker weer ingelogd zonder zijn wachtwoord in te geven.
- AC6: Op web blijft de gebruiker ingelogd na herladen, zoals nu.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Inloggen, app afsluiten, openen | Ingelogd |
| Happy | Uitloggen, app afsluiten, openen | Loginscherm |
| Rand | Lange sessie overschrijven met een kortere | Geen oude stukken over |
| Rand | Sessie met een emoji in de gebruikersnaam | Identiek teruggelezen |
| Fout | Eén stuk of het aantal ontbreekt | Loginscherm, geen crash |
| Fout | Starten in vliegtuigmodus met een verlopen token, daarna verbinden | Gebruiker wordt hersteld |
| Web | Bestaande Cypress-tests voor inloggen | Slagen |

**Bron:** R1, CAP-01, BR-01 tot BR-03, AF-01, ADR001, risico "Offline starten" in `architecture.md`, randvoorwaarde Android-build in `analysis.md`
**Demo:** inloggen op de gsm, de app wegvegen, openen en meteen Home zien.
**Waarde:** niet telkens opnieuw inloggen, en een app die op een toestel getest kan worden.
**Buiten scope:** `eas login`, `eas init` en `eas build` uitvoeren (doet Loïc zelf). Functies met camera, foto of locatie.

### Story_002: Alles zichtbaar naast notch, statusbalk en toetsenbord

- **Taak:** 2
- **Layer tags:** Front-End
- **Afhankelijk van:** Story_001, om op een gsm te kunnen testen
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik dat niets onder de notch, statusbalk of het toetsenbord valt, zodat ik alles kan lezen en aantikken met één hand.

**Op te leveren**

- Elk scherm houdt rekening met de veilige zones, centraal opgelost in `Screen`.
- Invoervelden en knoppen blijven bereikbaar met het toetsenbord open.

**Regels**

- BR-04: tekst en knoppen blijven buiten de statusbalk, de notch en de navigatiebalk.
- BR-05: het actieve veld en "Post rating" blijven bereikbaar met het toetsenbord open.
- BR-06: de webversie krijgt geen extra lege ruimte.

**Acceptatiecriteria**

- AC1: Gegeven een gsm met notch, als de gebruiker login, Home, Toevoegen, Mijn ratings, Groepen, groepsdetail of Profiel opent, dan valt er geen tekst of knop onder een systeembalk of de notch.
- AC2: Op geen enkel scherm staat de ruimte voor een veilige zone er dubbel.
- AC3: Gegeven een open toetsenbord op Toevoegen, als de gebruiker een review typt, dan ziet hij het veld en kan hij "Post rating" bereiken door te scrollen.
- AC4: Gegeven het groepsdetail, als de gebruiker de Android-terugknop gebruikt, dan komt hij op Groepen.
- AC5: Op web van 360 px breed zonder veilige zone is de weergave gelijk aan die van vóór deze story.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Alle zeven schermen openen op een gsm met notch | Alles leesbaar en aantikbaar |
| Happy | Review typen op Toevoegen | Veld zichtbaar, knop bereikbaar |
| Rand | Inloggen en registreren met het toetsenbord open | Velden en knop bereikbaar |
| Rand | Navigatie met gebaren en met drie knoppen | Tabbalk en onderste knoppen vrij |
| Rand | Lange lijst scrollen | Laatste kaart volledig zichtbaar |
| Web | Schermen op 360 px vergelijken met de live PWA | Geen extra ruimte |

**Bron:** R2, CAP-02, BR-04 tot BR-06
**Demo:** elk scherm tonen op de gsm en een review typen.
**Waarde:** de app is bruikbaar op een echte gsm.
**Buiten scope:** andere wijzigingen aan het ontwerp.

---

## Epic: Foto en locatie

- **Doel:** een gebruiker toont zijn groepen wat hij drinkt en waar.
- **Scope:** één foto per rating, met optioneel één locatie. Alleen zichtbaar voor de eigenaar en de gekozen groepen.
- **Bron:** R3, R4
- **Stories:** Story_003, Story_004, Story_005

### Story_003: Een foto uit de galerij bij een rating, alleen zichtbaar voor je groepen

- **Taak:** 3
- **Layer tags:** Persistency, Security, Business, Integration, Front-End
- **Afhankelijk van:** Story_001
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik een foto uit mijn galerij bij een rating zetten, zodat alleen mijn gekozen groepen zien wat ik dronk.

**Op te leveren**

- Een strengere leesregel voor foto's in `002_photo_privacy.sql` (ADR002). Loïc voert die uit vóór iemand een foto kan uploaden.
- Een optioneel fotoblok op Toevoegen met kiezen, voorbeeld en verwijderen, op Android en web.
- De foto is zichtbaar in de feed en in Mijn ratings.

**Regels**

- BR-07: een foto is optioneel, met hoogstens één per rating.
- BR-08 en BR-09: alleen de eigenaar en de leden van de gekozen groepen kunnen de foto openen. Zonder groep alleen de eigenaar.
- BR-10: een gebruiker kan alleen eigen foto's toevoegen of verwijderen.
- BR-11: toestemming, als Android die nodig heeft, wordt pas gevraagd na een tik op de knop.
- BR-12: verborgen locatiegegevens in het bestand worden niet bewaard.

**Acceptatiecriteria**

- AC1: Gegeven een gekozen foto, als de gebruiker de rating post, dan staat de foto in Mijn ratings en in de feed van de gekozen groepen.
- AC2: Gegeven een gekozen foto, als de gebruiker op "Verwijder foto" tikt, dan verdwijnt het voorbeeld en wordt de rating zonder foto gepost.
- AC3: Gegeven een foto die met groep A gedeeld is, als een ingelogde gebruiker buiten groep A ze met het juiste pad opvraagt, dan krijgt hij ze niet.
- AC4: Gegeven een buitenstaander die het pad van andermans foto in zijn eigen rating zet, als hij de foto opvraagt, dan krijgt hij ze niet.
- AC5: Gegeven een foto met gps-gegevens in het bestand, als ze geüpload is, dan bevat het bewaarde bestand geen gps-gegevens.
- AC6: Gegeven een geweigerde toestemming, dan ziet de gebruiker uitleg en kan hij posten zonder foto. Kan de app niet meer vragen, dan is er een knop naar de instellingen.
- AC7: Als de gebruiker het kiezen annuleert, dan blijft het formulier gelijk en verschijnt er geen fout.
- AC8: Als het uploaden mislukt, dan wordt er geen rating bewaard, verschijnt er een fout en blijft het formulier ingevuld.
- AC9: Als het opslaan van de rating mislukt na de upload, dan verwijdert de app de foto weer.
- AC10: Een rating zonder foto, of waarvan de foto niet te laden is, wordt gewoon zonder foto getoond.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Foto kiezen en posten, op Android en op web | Zichtbaar in Mijn ratings en de feed |
| Happy | Raten zonder foto | Werkt zoals voorheen |
| Autorisatie | Drie accounts: eigenaar, groepslid, buitenstaander | Alleen de eerste twee zien de foto |
| Autorisatie | Foto bij een rating zonder groep | Alleen de eigenaar ziet ze |
| Autorisatie | Vreemd fotopad in een eigen rating | Geen toegang |
| Autorisatie | Uploaden naar de map van een andere gebruiker | Geweigerd |
| Negatief | Toestemming weigeren, kiezen annuleren | Uitleg, of geen wijziging |
| Fout | Upload mislukt | Geen rating, formulier blijft |
| Fout | Rating opslaan mislukt na de upload | Geen losse foto |
| Fout | Alleen het delen mislukt | Rating en foto blijven, met de bestaande melding |

**Bron:** R3, CAP-03, BR-07 tot BR-12, AF-02 tot AF-05, NFR-02, NFR-03, ADR002
**Demo:** een foto posten en ze tonen bij een groepslid, maar niet bij een buitenstaander.
**Waarde:** foto's delen met vrienden zonder dat vreemden ze zien.
**Buiten scope:** een foto maken (Story_004), een foto wijzigen na het posten, profielfoto's uploaden.
**Aanvaard risico:** een signed URL werkt tot 1 uur voor wie de link heeft (ADR002).

### Story_004: Een foto maken met de camera bij een rating

- **Taak:** 3
- **Layer tags:** Integration, Front-End
- **Afhankelijk van:** Story_003
- **Regressie:** ja

**Beschrijving**
Als gebruiker op café wil ik meteen een foto van mijn bier maken, zodat ik ze niet eerst in mijn galerij hoef te zetten.

**Op te leveren**

- Een knop "Maak foto" op Toevoegen in de Android-app. De foto volgt daarna dezelfde weg als in Story_003.

**Regels**

- BR-11: cameratoestemming wordt pas gevraagd na een tik op "Maak foto".
- BR-07 tot BR-10 en BR-12 gelden ook hier.
- BR-40: op web staat de knop er niet.

**Acceptatiecriteria**

- AC1: Gegeven toestemming voor de camera, als de gebruiker een foto maakt, dan ziet hij een voorbeeld en kan hij ze posten of verwijderen.
- AC2: Als hij een nieuwe foto maakt terwijl er al een in het formulier zit, dan vervangt die de vorige.
- AC3: Als hij de camera weigert, dan ziet hij uitleg en kan hij een foto kiezen of posten zonder foto. Kan de app niet meer vragen, dan is er een knop naar de instellingen.
- AC4: Als hij de camera sluit zonder foto, dan blijft het formulier gelijk en verschijnt er geen fout.
- AC5: Op web staat alleen "Kies uit galerij".

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Foto maken en posten | Zichtbaar in Mijn ratings en de feed |
| Rand | Galerijfoto vervangen door een camerafoto | Eén foto bij de rating |
| Negatief | Camera weigeren | Uitleg, raten lukt |
| Negatief | Camera definitief weigeren | Knop naar de instellingen |
| Negatief | Camera annuleren | Geen wijziging, geen fout |
| Web | Toevoegen openen | Geen knop "Maak foto" |

**Bron:** R3, R10, CAP-03, CAP-10, BR-07 tot BR-12, BR-40, AF-02, AF-03, NFR-03
**Demo:** een bier fotograferen en de rating posten.
**Waarde:** raten met foto gaat snel op café.
**Buiten scope:** een eigen camerascherm, filters, video.

### Story_005: Je locatie bij een foto delen of verwijderen

- **Taak:** 4
- **Layer tags:** Persistency, Integration, Business, Front-End, Security
- **Afhankelijk van:** Story_003. Test ook met een camerafoto als Story_004 klaar is
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik kiezen of mijn locatie bij een foto staat, zodat mijn groep ziet waar ik ben als ik dat wil.

**Op te leveren**

- Drie optionele kolommen op `ratings` in `003_rating_location.sql` (ADR003). Loïc voert die uit vóór de nieuwe code start.
- Eén keer de locatie ophalen bij een foto, met uitleg, status en verwijderknop in het formulier.
- Een plaatsnaam en de knop "Open in kaart" in de feed en in Mijn ratings.

**Regels**

- BR-13: één keer per toegevoegde foto, alleen terwijl de app open is.
- BR-14: zonder foto geen locatie. De database dwingt dit ook af.
- BR-15: de locatie is alleen vóór het posten te verwijderen (B1).
- BR-16: alleen wie de rating mag zien, ziet de locatie.
- BR-17: de plaatsnaam staat erbij als die gevonden is. De kaartknop staat er altijd bij een locatie.
- Breedte- en lengtegraad zijn geldig en samen ingevuld of samen leeg. Een plaatsnaam is hoogstens 120 tekens en bestaat alleen samen met coördinaten.

**Acceptatiecriteria**

- AC1: Als de gebruiker een foto toevoegt en er is nog geen toestemming, dan legt de app eerst uit "Je groep ziet waar je bent." en vraagt ze daarna toestemming.
- AC2: Gegeven toestemming, als de locatie gevonden is, dan toont het formulier dat ze erbij zit, met een knop om ze te verwijderen.
- AC3: Als de gebruiker de locatie verwijdert, dan blijft de foto en wordt er geen locatie bewaard.
- AC4: Als hij de foto verwijdert, dan verdwijnt ook de locatie. Een locatie die pas daarna binnenkomt, wordt genegeerd.
- AC5: Bij weigering, uitgeschakelde gps of een time-out blijft de foto en kan hij posten zonder locatie.
- AC6: Gegeven een rating met locatie, dan zien de eigenaar en de gekozen groepen de plaatsnaam en opent "Open in kaart" de juiste plek.
- AC7: Is er geen plaatsnaam gevonden, dan worden de coördinaten bewaard en werkt "Open in kaart".
- AC8: De database weigert een locatie zonder foto, ongeldige coördinaten en een halve locatie.
- AC9: Bestaande ratings zonder locatie worden getoond zoals voorheen.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Foto met toestemming posten | Plaatsnaam en kaartknop zichtbaar |
| Happy | Locatie verwijderen, foto behouden | Rating met foto, zonder locatie |
| Rand | Foto vervangen terwijl de locatie nog geladen wordt | Alleen de locatie van de nieuwe foto |
| Rand | Geen plaatsnaam gevonden | Kaartknop werkt |
| Negatief | Weigeren, gps uit, time-out | Posten lukt zonder locatie |
| Autorisatie | Buitenstaander vraagt de rating op | Geen rating en geen locatie |
| Validatie | Locatie zonder foto, of alleen een breedtegraad | Database weigert |
| Web | Browser weigert de locatie | App werkt verder |

**Bron:** R4, CAP-04, BR-13 tot BR-17, AF-06, AF-07, B1, NFR-02, NFR-03, ADR003
**Demo:** een foto met locatie posten en de plek openen vanaf een ander account in de groep.
**Waarde:** de groep weet waar je bent, en je beslist zelf of je dat deelt.
**Buiten scope:** de locatie na het posten verwijderen, live locatie, locatie op de achtergrond.

---

## Epic: Groepen

- **Doel:** vrienden komen snel in dezelfde groep.
- **Scope:** de QR-code tonen en scannen. Joinen met een ingetypte code bestaat al en blijft.
- **Bron:** R5
- **Stories:** Story_006

### Story_006: Een groep joinen met een QR-code

- **Taak:** 5
- **Layer tags:** Business, Integration, Front-End
- **Afhankelijk van:** Story_001
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik de QR-code van een vriend scannen, zodat ik lid word van zijn groep zonder een code te typen.

**Op te leveren**

- Een QR-code op het groepsdetail, op Android en web, met de inhoud uit ADR004.
- Een scanscherm vanaf Groepen in de Android-app, met bevestiging voor het joinen.

**Regels**

- BR-18: elk groepslid kan de QR-code van zijn groep tonen.
- BR-19: alleen tekst die volledig past bij `BIERAPP:<6 letters of cijfers>` wordt aanvaard.
- BR-20: één scan geeft hoogstens één poging om te joinen.
- BR-21: de code intypen blijft altijd mogelijk.
- BR-22: de scanknop staat alleen in de Android-app.

**Acceptatiecriteria**

- AC1: Gegeven een groepsdetail, dan toont de app een QR-code die de scanner van Bierapp herkent, op Android en web.
- AC2: Gegeven een geldige QR-code, als de gebruiker ze scant, dan ziet hij de herkende code en wordt hij pas lid na bevestiging.
- AC3: Na bevestiging krijgt hij dezelfde melding als bij het intypen en staat de groep in zijn lijst.
- AC4: Als hij de bevestiging annuleert, dan wordt hij geen lid.
- AC5: Bij een QR-code die niet van Bierapp is, ziet hij een duidelijke melding en gebeurt er geen poging om te joinen.
- AC6: Bij een onbekende groepscode, of als hij al lid is, ziet hij een passende melding en verandert er niets.
- AC7: Blijft de camera dezelfde code zien, dan verschijnt er maar één bevestiging.
- AC8: Cameratoestemming wordt pas gevraagd bij het openen van de scanner. Bij weigering ziet hij uitleg en kan hij de code intypen.
- AC9: De camera staat uit als het scanscherm niet zichtbaar is, en het scanscherm is geen tab.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | QR-code op de laptop scannen met een ander account | Lid na bevestiging |
| Rand | Camera lang op dezelfde code houden | Eén bevestiging |
| Negatief | QR-code van een website | Melding, niet gejoind |
| Negatief | `BIERAPP:` met 5 of 7 tekens, of met extra tekst | Geweigerd |
| Negatief | Geldige vorm, onbekende code | Melding |
| Negatief | Al lid van de groep | Melding, geen wijziging |
| Negatief | Camera geweigerd | Uitleg, intypen werkt |
| Web | Groepen en groepsdetail openen | QR-code zichtbaar, geen scanknop |
| Web | Bestaande Cypress-tests voor groep joinen | Slagen |

**Bron:** R5, CAP-05, BR-18 tot BR-22, AF-08 tot AF-10, NFR-03, ADR004
**Demo:** een groep tonen op de laptop en joinen met de gsm.
**Waarde:** een vriend toevoegen aan tafel duurt enkele seconden.
**Buiten scope:** deep links, de QR-code delen als afbeelding, codes laten vervallen.

---

## Epic: Betrouwbaar op café

- **Doel:** de app blijft bruikbaar bij een slechte verbinding.
- **Scope:** melden, herladen en het formulier behouden terwijl de app open is. Geen synchronisatie.
- **Bron:** R6
- **Stories:** Story_007

### Story_007: Een melding zonder internet, met behoud van je formulier

- **Taak:** 6a
- **Layer tags:** Front-End, Integration
- **Afhankelijk van:** Story_001, Story_003, Story_005 (de foto en de locatie moeten ook bewaard blijven)
- **Regressie:** ja

**Beschrijving**
Als gebruiker op café wil ik zien dat ik geen internet heb en mijn ingevulde rating behouden, zodat ik later opnieuw kan posten.

**Op te leveren**

- Een smalle balk op alle schermen, ook op login.
- Home, Mijn ratings en Groepen laden opnieuw als de verbinding terug is.
- Een mislukte post laat het volledige formulier staan.

**Regels**

- BR-23: de melding blokkeert niets en verdwijnt als de verbinding terug is.
- BR-24: bij mislukt posten blijft alles staan, ook de foto en de locatie. De gebruiker probeert zelf opnieuw.
- BR-25: dit geldt zolang de app open is (B2). Er wordt niets automatisch verstuurd.
- BR-26: Home, Mijn ratings en Groepen laden opnieuw bij verbinding.

**Acceptatiecriteria**

- AC1: Als de verbinding wegvalt, dan toont elk scherm "Geen internet. Je ziet misschien oude gegevens." onder de statusbalk, en blijft de app bruikbaar.
- AC2: Als de verbinding terug is, dan verdwijnt de balk en laadt het zichtbare scherm (Home, Mijn ratings of Groepen) één keer opnieuw.
- AC3: Is de status bij het opstarten nog onbekend, dan verschijnt er geen balk.
- AC4: Gegeven een ingevuld formulier met foto en locatie, als posten zonder internet mislukt, dan ziet de gebruiker een duidelijke fout en staat alles er nog.
- AC5: Als hij met internet opnieuw post, dan wordt de rating één keer bewaard.
- AC6: Er wordt niets verstuurd zonder dat de gebruiker zelf opnieuw post.
- AC7: Een schermlezer kondigt de balk aan.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Vliegtuigmodus aan en uit op elk scherm | Balk verschijnt en verdwijnt |
| Happy | Verbinding terug op Home | Eén keer herladen |
| Rand | App starten met internet | Balk flitst niet |
| Rand | Uitgelogd zonder internet | Balk op het loginscherm |
| Fout | Posten zonder internet, daarna opnieuw met internet | Formulier blijft, één rating |
| Web | "Offline" in de Chrome DevTools | Zelfde gedrag |

**Bron:** R6, CAP-06, BR-23 tot BR-26, AF-11, B2
**Demo:** vliegtuigmodus aan, posten, fout zien, vliegtuigmodus uit en opnieuw posten.
**Waarde:** een slechte verbinding kost de gebruiker geen ingevulde rating.
**Buiten scope:** ratings in een wachtrij, een formulier bewaren na het afsluiten van de app.
**Aanvaard risico:** valt de verbinding weg net na het opslaan, dan kan opnieuw posten een dubbele rating geven (`architecture.md`, hoofdstuk 6).

---

## Epic: Account en privacy

- **Doel:** de gebruiker beheert zijn eigen gegevens en weet wat de app ermee doet.
- **Scope:** gebruikersnaam, account verwijderen en privacyverklaring. Geen e-mail of wachtwoord wijzigen.
- **Bron:** R7, R8, R9
- **Stories:** Story_008, Story_009, Story_010

### Story_008: Je gebruikersnaam aanpassen

- **Taak:** 6b
- **Layer tags:** Business, Front-End
- **Afhankelijk van:** None
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik mijn gebruikersnaam aanpassen, zodat mijn vrienden mij herkennen.

**Op te leveren**

- Op Profiel: de naam met een knop "Wijzig", daarna een veld met opslaan en annuleren.
- De nieuwe naam is meteen zichtbaar op Profiel en Home.

**Regels**

- BR-27: 3 tot 30 tekens, zonder spaties vooraan en achteraan mee te tellen. Dezelfde controle als bij registreren.
- BR-28: uniek zonder hoofdlettergevoeligheid.
- BR-29: alleen de eigen naam.

**Acceptatiecriteria**

- AC1: Gegeven een geldige, vrije naam, als de gebruiker opslaat, dan tonen Profiel en Home meteen de nieuwe naam, ook na een herstart.
- AC2: Groepsleden zien de nieuwe naam zodra hun gegevens opnieuw laden.
- AC3: Bij een naam korter dan 3 of langer dan 30 tekens ziet hij een melding over de lengte en blijft de oude naam.
- AC4: Bij een bezette naam, ook met andere hoofdletters, ziet hij "Deze gebruikersnaam is al in gebruik." en blijft de oude naam.
- AC5: Als hij annuleert, dan verandert er niets.
- AC6: Een poging om de naam van een andere gebruiker te wijzigen, verandert niets in de database.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Naam wijzigen, naar Home gaan, app herstarten | Overal de nieuwe naam |
| Rand | Precies 3 en precies 30 tekens | Aanvaard |
| Rand | Spaties rond een geldige naam | Bewaard zonder die spaties |
| Rand | Alleen hoofdletters van de eigen naam wijzigen | Aanvaard |
| Validatie | 2 tekens, 31 tekens, alleen spaties | Melding, oude naam blijft |
| Negatief | Naam van een ander, met andere hoofdletters | Melding, oude naam blijft |
| Negatief | Annuleren | Geen wijziging |
| Autorisatie | Profiel van een ander bijwerken | Geen wijziging |

**Bron:** R7, CAP-07, BR-27 tot BR-29, AF-12, AF-13
**Demo:** de naam wijzigen en ze meteen op Home zien.
**Waarde:** een typfout of oude naam is te herstellen zonder nieuw account.
**Buiten scope:** e-mail, wachtwoord en profielfoto wijzigen.

### Story_009: Je account en foto's verwijderen

- **Taak:** 6c
- **Layer tags:** Persistency, Security, Business, Front-End
- **Afhankelijk van:** Story_001 (veilige opslag wissen), Story_003 (foto's)
- **Regressie:** ja, alleen met een wegwerpaccount

**Beschrijving**
Als gebruiker wil ik mijn account en foto's verwijderen, zodat mijn gegevens weg zijn zonder dat mijn vrienden hun groep verliezen.

**Op te leveren**

- Een rode knop onderaan Profiel, met uitleg en bevestiging op het scherm zelf.
- De functie uit `004_delete_account.sql` (ADR005), uitgevoerd door Loïc.
- Verwijderen in vaste volgorde: foto's, account, sessie op het toestel.

**Regels**

- BR-30: zonder bevestiging wordt er niets verwijderd. De gebruiker typt VERWIJDER.
- BR-31: alleen het eigen account.
- BR-32: foto's, ratings met review en locatie, en lidmaatschappen verdwijnen.
- BR-33: een groep met andere leden blijft. Het lid dat er het langst in zit, wordt maker.
- BR-34: een groep zonder andere leden verdwijnt.
- BR-35: toegevoegde bieren en cafés blijven, zonder verwijzing naar de gebruiker.
- BR-02: er blijft geen login op het toestel.

**Acceptatiecriteria**

- AC1: Als de gebruiker op "Account verwijderen" tikt, dan legt de app uit wat verdwijnt en wat blijft, en kan hij pas verder na het typen van VERWIJDER.
- AC2: Als hij annuleert of iets anders typt, dan wordt er niets verwijderd.
- AC3: Na bevestiging ziet hij het loginscherm, kan hij niet meer inloggen met dat account en is de sessie op het toestel gewist.
- AC4: Zijn foto's, ratings en lidmaatschappen zijn weg, ook uit de feed van zijn groepen en ook bij meer dan 100 foto's.
- AC5: Gegeven een groep van hem met andere leden, dan blijft de groep met haar leden en hun ratings bestaan en is het langst aanwezige lid de maker.
- AC6: Een groep waar hij alleen in zat, is weg.
- AC7: Als het verwijderen van de foto's mislukt, dan blijft het account bestaan, ziet hij een fout en kan hij opnieuw proberen.
- AC8: Als het verwijderen van het account mislukt na de foto's, dan ziet hij een fout en kan hij opnieuw proberen.
- AC9: Een niet-ingelogde gebruiker kan de functie niet uitvoeren, en niemand kan er een ander account mee verwijderen.
- AC10: Bieren en cafés die hij toevoegde, blijven beschikbaar voor anderen.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Wegwerpaccount met foto en rating verwijderen | Alles weg, loginscherm |
| Happy | Maker van een groep met twee andere leden | Groep blijft, oudste lid is maker |
| Rand | Maker is het enige lid | Groep weg |
| Rand | Account zonder foto's | Verwijderen lukt |
| Rand | Meer dan 100 foto's | Alle foto's weg |
| Negatief | Annuleren of "verwijder" fout typen | Niets verwijderd |
| Fout | Internet weg vóór de foto's verwijderd zijn | Account blijft, fout |
| Fout | Databasefunctie mislukt, daarna opnieuw | Tweede poging lukt |
| Autorisatie | Functie aanroepen zonder login | Geweigerd |

**Bron:** R8, CAP-08, BR-02, BR-30 tot BR-35, AF-14, ADR005
**Demo:** een wegwerpaccount verwijderen en bij een ander lid tonen dat de groep blijft.
**Waarde:** controle over eigen gegevens, zonder schade voor de groep.
**Buiten scope:** een account herstellen, gegevens exporteren.
**Let op:** verwijderen is definitief. Test nooit met een echt, demo- of testaccount.

### Story_010: De privacyverklaring lezen zonder account

- **Taak:** 6c
- **Layer tags:** Front-End
- **Afhankelijk van:** Story_003, Story_005 en Story_009, want de verklaring beschrijft hoe die werken
- **Regressie:** ja

**Beschrijving**
Als bezoeker wil ik de privacyverklaring lezen zonder account, zodat ik weet wat er met mijn gegevens gebeurt voor ik registreer.

**Op te leveren**

- Een leesbaar scherm buiten het ingelogde deel, met een link op registreren en op Profiel.

**Regels**

- BR-36: te lezen zonder account.
- BR-37: beschrijft alleen wat de app echt doet: welke gegevens, wie ze ziet, hoe lang, wie ze verwerkt en hoe je ze verwijdert.
- BR-38: vermeldt dat een locatie na het posten alleen verdwijnt door het account te verwijderen, en dat bieren en cafés blijven bestaan.

**Acceptatiecriteria**

- AC1: Gegeven een bezoeker zonder account, als hij op de link bij registreren tikt, dan ziet hij de verklaring en kan hij terug naar registreren.
- AC2: Gegeven een ingelogde gebruiker, als hij op de link op Profiel tikt, dan ziet hij de verklaring en kan hij terug naar Profiel.
- AC3: De tekst behandelt login, e-mail, gebruikersnaam, ratings, foto's, locatie en groepen, en noemt Supabase als verwerker.
- AC4: De tekst bevat de twee punten van BR-38 en legt uit hoe je het account verwijdert.
- AC5: Elke uitspraak klopt met de code en met hoofdstuk 5 van `analysis.md`.
- AC6: De tekst noemt Frankfurt, Duitsland (EU) als plaats waar Supabase de gegevens bewaart. Zolang het contactadres onbekend is, staat er `[CONTACTADRES]`. Vóór het indienen is het ingevuld.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Uitgelogd openen vanaf registreren | Leesbaar, terug werkt |
| Happy | Openen vanaf Profiel | Leesbaar, terug werkt |
| Rand | Rechtstreeks naar de URL op web, uitgelogd | Geen doorverwijzing naar login |
| Rand | Lange tekst op een kleine gsm | Volledig te scrollen |
| Inhoud | Tekst vergelijken met BR-37, BR-38 en de code | Alles klopt |

**Bron:** R9, CAP-09, BR-36 tot BR-38
**Demo:** de verklaring openen vanaf registreren, zonder in te loggen.
**Waarde:** duidelijkheid over gegevens vóór iemand een account maakt.
**Buiten scope:** toestemming laten aanvinken, een Engelse versie.
**Beslist**

- OQ-01: de gegevens staan bij Supabase in `eu-central-1` (Frankfurt, Duitsland). Nagekeken door Loïc op 22 december 2026. Dit vervangt het invulveld `[REGIO SUPABASE]` uit `taak-6c.md`.

**Open vraag (blokkeert het bouwen niet)**

- OQ-02: welk contactadres komt in de verklaring? Loïc vult dit in.

---

## Epic: Codekwaliteit

- **Doel:** de bestaande code volgt de schoolregels.
- **Scope:** de afwijkingen die hieronder staan. Geen nieuw gedrag.
- **Bron:** schoolregels en design in `CLAUDE.md`, "Afwijkingen van de schoolregels" in `project-context.md`
- **Stories:** Story_011

### Story_011: Code opruimen volgens de schoolregels

- **Taak:** 6d
- **Layer tags:** Front-End
- **Afhankelijk van:** None. Voer ze als laatste uit, zodat ook de nieuwe code nagekeken wordt
- **Regressie:** ja

Dit is een technische story, op uitdrukkelijke vraag van Loïc. Ze komt niet uit R1 tot R10.

**Beschrijving**
Als ontwikkelaar wil ik dat de code de schoolregels volgt, zodat ze klaar is om in te dienen en voor schermlezers beter werkt.

**Op te leveren**

- Geen zichtbare restanten van de starter.
- Typen zonder `null` of onverklaarde `as` in `Row`, `Stack` en `Menu`.
- Ontbrekende labels en rollen toegevoegd.
- Een lijst van wat overblijft, met de reden.

**Regels**

- Geen `null`, geen `never`, en geen `as` zonder commentaar met de reden.
- API-calls staan alleen in `src/services`.
- Alles wat klikbaar is, heeft een `accessibilityLabel` en `accessibilityRole`.
- Mappen en ongebruikte basiscomponenten blijven staan.
- Uiterlijk en gedrag blijven gelijk, behalve de doorverwijzing van `details`.

**Acceptatiecriteria**

- AC1: Als iemand `/details/<id>` opent, dan komt hij op Home (of op login als hij uitgelogd is). De map `details` bestaat nog.
- AC2: `Row.tsx` en `Stack.tsx` gebruiken geen `as keyof typeof styles` meer, en `Menu.tsx` geeft geen `null` terug.
- AC3: `Checkbox`, `Radio` en `Menu` hebben een label en rol. Een klikbare `Card` en de link in `WeekStats` hebben ook een label.
- AC4: Een zoektocht in `app/` en `src/` naar `any`, `null`, `never`, `as` en `console.log` geeft alleen resultaten met een reden in de lijst. `import ... as` en `as const` tellen niet mee.
- AC5: Een zoektocht naar API-calls buiten `src/services` geeft geen resultaten, of ze staan in de lijst.
- AC6: De schermen zien er hetzelfde uit als vóór deze story.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | `/details/1` openen, ingelogd en uitgelogd | Home, of login |
| Happy | TalkBack op Home, Groepen en Toevoegen | Kaarten en link hebben een duidelijke naam |
| Rand | Schermen met alle maten van `gap` en `padding` vergelijken | Geen verschil |
| Rand | `Menu` openen en sluiten in Storybook | Werkt zoals voorheen |
| Web | Alle bestaande Cypress-tests | Slagen |

**Bron:** schoolregels in `CLAUDE.md`, `project-context.md` (afwijkingen), NFR-01, BR-39. De labels en rollen in AC3 staan niet in `taak-6d.md`. Loïc keurde ze goed op 22 december 2026.
**Demo:** de zoekresultaten tonen en de app met TalkBack bedienen.
**Waarde:** de code voldoet aan de eisen van school en de app is toegankelijker.
**Buiten scope:** ongebruikte componenten verwijderen, de mappenstructuur wijzigen, `cypress.env.example.json` toevoegen.

---

## Epic: Instellingen, taal en weergave

- **Doel:** iedereen kan de app lezen en bedienen in zijn taal en met genoeg contrast, en weet bij het registreren waarmee hij akkoord gaat.
- **Scope:** akkoord bij registreren, een juiste privacytekst, het scherm Instellingen met weergave en taal. Geen databasewijziging.
- **Bron:** opdracht van Loïc van 28 december 2026: E1 (akkoord en privacytekst), E2 (instellingen en weergave), E3 (taal)
- **Stories:** Story_012, Story_013, Story_014, Story_015

Voor deze vier stories geldt ook:

- **DoD-7:** de unit tests en Cypress slagen, samen met DoD-2. Pas dan begint het volgende deel. Geen bestaande test wordt verzwakt of verwijderd.
- **DoD-8:** wat Cypress niet kan testen, zoals TalkBack, de statusbalk en de taal van het toestel op Android, staat als gsm-test in `test-results.md`.

### Story_012: Akkoord gaan met de privacyverklaring bij het registreren

- **Deel:** 1
- **Layer tags:** Front-End, Security
- **Afhankelijk van:** Story_010
- **Regressie:** ja

**Beschrijving**
Als bezoeker wil ik bewust akkoord gaan met de privacyverklaring, zodat ik weet wat er met mijn gegevens gebeurt voor mijn account bestaat.

**Op te leveren**

- Een verplicht vakje "Ik ga akkoord met de privacyverklaring" op registreren, met een link naar het bestaande privacyscherm.
- Het ingevulde formulier blijft staan als je van het privacyscherm terugkomt. Dit vervangt N31 voor registreren.

**Regels**

- BR-41: het vakje staat standaard uit. Zonder vinkje wordt er geen account gemaakt.
- BR-42: er wordt geen aparte datum bewaard. De aanmaakdatum van het account geldt als datum van akkoord. Er is geen migratie.
- BR-43: de ingevulde waarden, ook het wachtwoord en het vinkje, staan alleen in het geheugen. Nooit op schijf, in de URL of in logs.
- BR-44: ze worden gewist na registreren of inloggen, en als je naar inloggen wisselt.

**Acceptatiecriteria**

- AC1: Als de bezoeker registreren opent, dan staat het vakje uit. Op inloggen staat er geen vakje.
- AC2: Gegeven ingevulde velden zonder vinkje, als hij op "Account maken" tikt, dan ziet hij een melding dat hij eerst akkoord moet gaan, blijven de velden staan en wordt er niets naar Supabase gestuurd.
- AC3: Gegeven geldige velden en een vinkje, als hij op "Account maken" tikt, dan wordt het account gemaakt.
- AC4: Als hij de link opent en teruggaat, met de pijl of de terugknop van Android, dan staan alle velden en het vakje zoals hij ze achterliet.
- AC5: Als hij naar inloggen wisselt en terugkeert, of registreert en later uitlogt, dan zijn de velden leeg en staat het vakje uit.
- AC6: De link openen verandert het vinkje niet. Een schermlezer leest de naam van het vakje en of het aan of uit staat.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | Alles invullen, aanvinken, registreren | Account gemaakt |
| Negatief | Registreren zonder vinkje | Melding, geen aanvraag |
| Negatief | Aanvinken, weer uitvinken, registreren | Melding, geen aanvraag |
| Rand | Invullen, verklaring openen, terug | Alles staat er nog, ook het wachtwoord |
| Rand | Wisselen naar inloggen en terug | Leeg en uitgevinkt |
| Fout | Registreren mislukt, bijvoorbeeld door een bezette naam | Melding, velden en vinkje blijven |
| Beveiliging | URL en opslag nakijken na het invullen | Geen ingevulde waarden |
| Web | Pagina herladen | Velden leeg |
| Gsm | Terugknop van Android vanaf de verklaring | Alles staat er nog |

**Bron:** E1, R9, BR-36, N31
**Demo:** registreren zonder vinkje, de melding zien, de verklaring lezen, terugkeren en registreren.
**Waarde:** een duidelijk akkoord, zonder opnieuw te moeten typen.
**Buiten scope:** bestaande gebruikers opnieuw laten akkoord gaan, het akkoord intrekken, een nieuw privacyscherm, het formulier op Toevoegen (daar blijft N31 aanvaard).

### Story_013: Een privacyverklaring die klopt met de app

- **Deel:** 1, en opnieuw nagekeken na deel 2 en 3
- **Layer tags:** Front-End, Security
- **Afhankelijk van:** Story_010, Story_012
- **Regressie:** ja

**Beschrijving**
Als bezoeker wil ik een verklaring die klopt met wat de app echt doet, zodat ik weet waarmee ik akkoord ga.

**Op te leveren**

- Een nagekeken en verbeterde tekst op het bestaande privacyscherm, met een versiedatum.

**Regels**

- BR-37 en BR-38 blijven gelden: alleen wat de app echt doet, niets verzonnen.
- BR-45: de versiedatum staat op het scherm en verandert mee als de tekst inhoudelijk verandert.
- BR-46: weergave en taal komen pas in de tekst in het deel waarin ze gebouwd worden. Zo klopt de tekst na elke commit.
- BR-47: wat niet nagekeken is bij Supabase of Vercel, staat er niet als vaststaand feit.

**Acceptatiecriteria**

- AC1: De tekst is vergeleken met de code voor foto's, locatie en cafés, groepen, QR-code, offline gegevens, naam wijzigen, account verwijderen en het akkoord uit Story_012. Het resultaat per onderwerp staat in `development-summary.md`.
- AC2: De tekst zegt dat de aanmaakdatum van het account geldt als datum van akkoord.
- AC3: De tekst noemt Vercel voor de webversie, en technische gegevens zoals het IP-adres volgens BR-47 (N30).
- AC4: De versiedatum is zichtbaar.
- AC5: Na Story_014 staat erin dat de weergave op het toestel bewaard wordt, ook na uitloggen. Na Story_015 staat hetzelfde erin voor de taal.
- AC6: De links en de terugknop uit Story_010 blijven werken.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Inhoud | Elke zin naast de services en migraties leggen | Alles klopt |
| Inhoud | Na deel 1 zoeken naar weergave en taal | Staat er nog niet in |
| Inhoud | Na deel 2 en na deel 3 opnieuw nakijken | Tekst en versiedatum kloppen |
| Happy | De verklaring uitgelogd en ingelogd openen | Versiedatum zichtbaar, terug werkt |

**Bron:** E1, R9, BR-36 tot BR-38, N30
**Demo:** de verklaring openen en de versiedatum tonen.
**Waarde:** het akkoord gaat over een tekst die klopt.
**Buiten scope:** oude versies tonen, gebruikers melden dat de tekst veranderde.
**Open vraag (blokkeert het bouwen niet)**

- OQ-04: bewaart Supabase in dit project een logboek in `auth.audit_log_entries`? Loïc kan dit nakijken. Tot dan is de zin voorzichtig (BR-47).

### Story_014: Een weergave in zwart-wit kiezen in Instellingen

- **Deel:** 2
- **Layer tags:** Front-End
- **Afhankelijk van:** None. Voer ze uit na Story_013
- **Regressie:** ja

**Beschrijving**
Als slechtziende gebruiker wil ik de app in zuiver zwart-wit zetten, zodat ik alles kan lezen en bedienen.

**Op te leveren**

- Een scherm Instellingen, bereikbaar met een tandwiel op Profiel.
- De keuze Weergave: Normaal, Zwart op wit, Wit op zwart.
- Alle schermen volgen de gekozen weergave, ook login en privacy.

**Regels**

- BR-48: de keuze gaat meteen in en blijft bewaard op het toestel, ook na herstarten en uitloggen. Zonder keuze geldt Normaal.
- BR-49: in beide zwart-witmodi zijn tekst, iconen, knoppen en randen alleen `#000000` en `#FFFFFF`. Geen grijze tekst, schaduw of doorzichtigheid, ook niet voor een knop die uit staat.
- BR-50: knoppen en velden hebben in die modi een duidelijke rand en een zichtbare focus.
- BR-51: fouten, selectie en scores zijn nooit alleen aan kleur te herkennen, ook in Normaal niet. Er is altijd tekst, een icoon of een vorm bij.
- BR-52: foto's blijven in kleur. De QR-code is altijd zwart op een witte achtergrond.
- BR-53: alle kleuren staan centraal in `src/theme`, geen losse kleuren per scherm.

**Acceptatiecriteria**

- AC1: Als de gebruiker op het tandwiel op Profiel tikt, dan opent Instellingen en kan hij terug naar Profiel. Instellingen is geen tab.
- AC2: Als hij een weergave kiest, dan verandert de hele app meteen, ook de statusbalk en de tabbalk.
- AC3: Gegeven een gekozen weergave, als hij de app herstart of uitlogt, dan geldt die nog, ook op het loginscherm.
- AC4: In beide zwart-witmodi voldoet elk scherm aan BR-49 en BR-50, ook meldingen, laadschermen en lege lijsten.
- AC5: De gekozen optie, een fout en een score zijn te begrijpen zonder kleur.
- AC6: Foto's en de QR-code voldoen in de drie weergaven aan BR-52.
- AC7: Met de grootste lettergrootte van het toestel is er geen afgekapte tekst en blijft elke knop bereikbaar.
- AC8: Elke knop heeft een label en rol voor de schermlezer en een raakvlak van minstens 48 bij 48. De gekozen optie wordt als gekozen voorgelezen.
- AC9: Is de bewaarde keuze ongeldig of niet te lezen, dan start de app in Normaal zonder crash.
- AC10: In Normaal blijft het uiterlijk gelijk, behalve wat nodig is voor BR-51, AC7 en AC8.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | De drie weergaven na elkaar kiezen | Meteen zichtbaar op elk scherm |
| Happy | Kiezen en herladen, kiezen en uitloggen | Keuze blijft |
| Rand | Kleuren van beide zwart-witmodi nakijken in een unit test | Alleen zuiver zwart en wit |
| Rand | Groepsdetail in Wit op zwart | QR-code zwart op wit |
| Rand | Fout bij registreren en een gekozen groep in zwart-wit | Herkenbaar zonder kleur |
| Fout | Ongeldige bewaarde waarde | Normaal, geen crash |
| Web | Met Tab door login en Instellingen gaan | Focus duidelijk zichtbaar |
| Gsm | Statusbalk en tabbalk in elke weergave | Leesbaar |
| Gsm | Grootste lettergrootte, en TalkBack | Niets afgekapt, alles voorgelezen |
| Gsm | QR-code scannen in elke weergave | Herkend |

**Bron:** E2, NFR-01, Story_011
**Demo:** Wit op zwart kiezen, door de app gaan, uitloggen en het loginscherm tonen.
**Waarde:** de app is bruikbaar voor wie weinig contrast ziet.
**Buiten scope:** de weergave van het toestel automatisch volgen, een eigen lettergrootte in de app, de keuze bewaren in het account, een taalkeuze (Story_015).

### Story_015: De app in het Nederlands, Frans of Engels

- **Deel:** 3
- **Layer tags:** Front-End, Integration
- **Afhankelijk van:** Story_012, Story_013, Story_014
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik de app in het Nederlands, Frans of Engels gebruiken, zodat ik alles begrijp, ook waarmee ik akkoord ga.

**Op te leveren**

- Een taalkeuze in Instellingen en op login en registreren.
- Alle teksten in drie talen, met één vertaalbestand per taal.

**Regels**

- BR-54: zonder bewaarde keuze geldt de taal van het toestel. Is dat geen Nederlands, Frans of Engels, dan Engels.
- BR-55: de keuze gaat meteen in en blijft bewaard op het toestel, ook na herstarten en uitloggen.
- BR-56: alles wat de gebruiker ziet of hoort, is vertaald: schermen, knoppen, foutmeldingen uit services, toasts, de offline melding, lege lijsten, schermlezerlabels, uitleg bij toestemming, datums, getallen en de volledige privacytekst.
- BR-57: namen van bieren, cafés, groepen en gebruikers worden niet vertaald, ook reviews niet.
- BR-58: het woord om een account te wissen is in elke taal het woord dat het scherm vraagt. BR-30 blijft gelden.
- BR-59: alleen `expo-localization`, `i18next` en `react-i18next` komen erbij, met `npx expo install`.

**Acceptatiecriteria**

- AC1: Gegeven een eerste start, dan volgt de taal BR-54.
- AC2: Als de gebruiker een andere taal kiest in Instellingen, op login of op registreren, dan verandert alle tekst meteen. Wat al ingevuld is, blijft staan.
- AC3: Gegeven een gekozen taal, als hij de app herstart of uitlogt, dan geldt die nog, ook als het toestel een andere taal heeft.
- AC4: In het Frans en het Engels staat er op geen enkel scherm nog Nederlandse tekst, behalve namen en reviews (BR-57).
- AC5: Datums en getallen volgen de taal, bijvoorbeeld 4,5 in het Nederlands en 4.5 in het Engels.
- AC6: In elke taal kan de gebruiker zijn account alleen wissen met het woord op het scherm. De privacytekst noemt hetzelfde woord.
- AC7: Een test faalt als een sleutel in een van de drie talen ontbreekt.
- AC8: Een schermlezer hoort de labels in de gekozen taal.
- AC9: Is de bewaarde taal ongeldig of niet te lezen, dan geldt BR-54 en crasht de app niet.
- AC10: De bestaande tests draaien vast in het Nederlands en slagen.

**Testscenario's**

| Type | Scenario | Verwacht |
| --- | --- | --- |
| Happy | De drie talen kiezen op login en in Instellingen | Tekst verandert meteen |
| Happy | Kiezen en herladen, kiezen en uitloggen | Keuze blijft |
| Rand | Toestel in het Frans (België), en in het Duits | Frans, en Engels |
| Rand | Taal wisselen met een half ingevuld registratieformulier | Velden blijven staan |
| Rand | Langere Franse tekst op 360 px | Niets afgekapt |
| Negatief | In het Frans het Nederlandse woord typen om te wissen | Knop blijft uit |
| Fout | Foutmelding uit een service en de offline melding in elke taal | Vertaald |
| Fout | Sleutel weghalen uit één taalbestand | Test faalt |
| Gsm | Eerste start met een andere toesteltaal | Volgt BR-54 |
| Gsm | TalkBack en de toestemmingsvragen in elke taal | Uitleg van de app is vertaald |

**Bron:** E3, BR-30, BR-37
**Demo:** op login Frans kiezen, inloggen en in Instellingen naar Engels wisselen.
**Waarde:** ook Franstalige en Engelstalige vrienden kunnen de app gebruiken.
**Buiten scope:** andere talen, reviews vertalen, de keuze bewaren in het account.
**Let op**

- `expo-localization` bevat native code. Loïc moet daarna een nieuwe Android-build maken.
- De knoppen in het toestemmingsvenster komen van Android zelf en volgen de taal van het toestel.

---

### Story_016: Een profielfoto toevoegen, vervangen en verwijderen

- **Deel:** 4
- **Layer tags:** Front-End, Back-End
- **Afhankelijk van:** Story_003, Story_009, Story_014, Story_015
- **Regressie:** ja

**Beschrijving**
Als gebruiker wil ik een profielfoto, zodat mijn vrienden me snel herkennen.

**Regels**

- BR-60: de foto beheer je op Profiel: toevoegen, vervangen en verwijderen. Kiezen uit de galerij, en op Android ook de camera.
- BR-61: de foto staat overal rond. Zonder foto, of als ze niet laadt, staat er de eerste letter van de naam.
- BR-62: alleen jij en je groepsgenoten zien de foto (ADR002).
- BR-63: een oude foto wordt pas verwijderd als de nieuwe bewaard is (ADR006). Mislukt het bewaren, dan blijft de oude foto staan.

**Acceptatiecriteria**

- AC1: Als de gebruiker op Profiel een foto kiest, dan staat ze er meteen, ook na herladen. Ze staat ook in de feed op Home en bij de leden van een groep.
- AC2: Als hij de foto vervangt, dan verdwijnt het oude bestand pas nadat de nieuwe bewaard is.
- AC3: Als hij de foto verwijdert, dan staat overal weer de eerste letter en is het bestand weg.
- AC4: Als uploaden of bewaren mislukt, dan blijft de oude foto staan en volgt een melding in de taal van de app. Ze zegt niets over een rating.
- AC5: Annuleren verandert niets. Een geweigerde camera geeft uitleg.
- AC6: Tijdens het bewaren zijn de knoppen uit, zodat er geen twee foto's tegelijk vertrekken.
- AC7: Alles werkt in de drie talen en de drie weergaven, met een label en rol, en knoppen van minstens 48 hoog. De foto blijft in kleur.
- AC8: Een buitenstaander krijgt de foto niet, ook niet met het juiste pad.
- AC9: De privacytekst noemt de profielfoto en wie ze ziet.

**Bron:** opdracht van Loïc van 28 december 2026
**Buiten scope:** bijsnijden in de app, en tikken op een foto om ze groot te zien.

---

### Story_017: Een banner voor je groep

- **Deel:** 4
- **Layer tags:** Front-End, Back-End, Database
- **Afhankelijk van:** Story_016
- **Regressie:** ja

**Beschrijving**
Als maker van een groep wil ik een banner, zodat de groep meteen herkenbaar is.

**Regels**

- BR-64: alleen de maker kan de banner toevoegen, vervangen of verwijderen. De database dwingt dat af.
- BR-65: alleen leden van de groep zien de banner. De database dwingt dat af.
- BR-66: een banner verwijst altijd naar een bestand in de map van de maker.
- BR-67: krijgt een groep een andere maker, dan wordt de banner leeg.
- BR-68: een oude banner wordt pas verwijderd als de nieuwe bewaard is, zoals BR-63.

**Acceptatiecriteria**

- AC1: Als de maker op het groepsdetail een banner kiest, dan staat hij daar en in de groepenlijst, ook na herladen.
- AC2: Een gewoon lid ziet de banner, maar geen knoppen om hem te beheren.
- AC3: Een gewoon lid dat de banner toch rechtstreeks in de database wijzigt, verandert niets. De app meldt een geweigerde wijziging als fout, niet als gelukt.
- AC4: Een buitenstaander krijgt de banner niet, ook niet met het juiste pad. Wie uit de groep gaat, krijgt geen nieuwe link meer.
- AC5: Een maker kan geen foto uit de map van iemand anders als banner instellen.
- AC6: Verwijdert de maker zijn account, dan blijft de groep bestaan zonder banner. De nieuwe maker kan er een toevoegen.
- AC7: Zonder banner, of als hij niet laadt, blijft het bestaande icoon staan.
- AC8: Vervangen, verwijderen, fouten, talen en weergaven werken zoals in Story_016 (AC2 tot AC7).
- AC9: De privacytekst noemt de banner, wie hem ziet en wat er gebeurt als de maker zijn account verwijdert.

**Bron:** opdracht van Loïc van 28 december 2026
**Buiten scope:** een banner kiezen bij het maken van een groep, en het beheer doorgeven aan een ander lid.

---

## Traceerbaarheid

| Requirement | Regels en alternatieven | Story |
| --- | --- | --- |
| R1 | BR-01 tot BR-03, AF-01 | Story_001 (BR-02 ook in Story_009) |
| R2 | BR-04 tot BR-06 | Story_002 |
| R3 | BR-07 tot BR-12, AF-02 tot AF-05 | Story_003, Story_004 |
| R4 | BR-13 tot BR-17, AF-06, AF-07 | Story_005 |
| R5 | BR-18 tot BR-22, AF-08 tot AF-10 | Story_006 |
| R6 | BR-23 tot BR-26, AF-11 | Story_007 |
| R7 | BR-27 tot BR-29, AF-12, AF-13 | Story_008 |
| R8 | BR-30 tot BR-35, AF-14 | Story_009 |
| R9 | BR-36 tot BR-38 | Story_010 |
| R10 | BR-39, BR-40 | Elke story, via DoD-1 |
| Schoolregels | `CLAUDE.md` | Story_011, en elke story via DoD-5 |
| E1 Akkoord en privacytekst | BR-41 tot BR-47, N30, N31 | Story_012, Story_013 |
| E2 Instellingen en weergave | BR-48 tot BR-53 | Story_014 |
| E3 Taal | BR-54 tot BR-59 | Story_015 |
| E4 Profielfoto en groepsbanner | BR-60 tot BR-68, ADR006 | Story_016, Story_017 |

E1 tot E4 en BR-41 tot BR-68 komen uit de opdrachten van Loïc van 28 december 2026. Ze staan niet in `analysis.md`.

## Beslissingen en open vragen

| ID | Status | Antwoord |
| --- | --- | --- |
| OQ-01 | Beslist door Loïc op 22 december 2026 | Regio `eu-central-1` (Frankfurt), zie Story_010 |
| OQ-02 | Open, blokkeert niet | Contactadres voor de privacyverklaring, zie Story_010 |
| OQ-03 | Beslist door Loïc op 22 december 2026 | Alleen Android is goed. Geldt voor alle stories |
| OQ-04 | Open, blokkeert niet | Is `auth.audit_log_entries` gevuld in Supabase? Zie Story_013 |
| N30 | Wordt opgelost in Story_013 | Technische gegevens en Vercel komen in de privacytekst |
| N31 | Vervangen op 28 december 2026 | Was aanvaard op 23 december. Bij registreren blijven de velden nu wel staan, ook het wachtwoord, alleen in het geheugen (Story_012). Voor Toevoegen blijft N31 aanvaard |
| B3 | Beslist door Loïc op 28 december 2026 | Een vakje voor akkoord en een Engelse versie stonden buiten scope in Story_010. Story_012 en Story_015 vervangen dat |
| B4 | Beslist door Loïc op 28 december 2026 | De app komt in drie talen. Dit gaat voor op "alle teksten in het Nederlands" in `CLAUDE.md` |
| B5 | Beslist door Loïc op 28 december 2026 | Geen aparte datum van akkoord en geen migratie (BR-42) |
| B6 | Keuze van story-writer op 28 december 2026 | Weergave en taal worden per toestel bewaard, niet per account. Wie hetzelfde toestel gebruikt, krijgt dezelfde keuze |

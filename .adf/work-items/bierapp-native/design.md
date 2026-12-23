# Design: bierapp-native

- **Datum:** 22 december 2026
- **Status:** goedgekeurd door Loïc op 22 december 2026
- **Bijgewerkt:** 23 december 2026, gelijkgezet met de gebouwde code na de code review (N25, N33, N34, N36 en N37)
- **Basis:** `stories.md`, `.adf/architecture/`, `docs/wireframes`, `src/theme/colors.ts` en de bestaande schermen
- **Ontwerpprincipes:** de 9 uit de cursus (hoofdstuk 3.2), zoals ze in `docs/stappenplan.md` bij stap 10 staan

## 1. Overzicht

| Story | Onderwerp | Scherm |
| --- | --- | --- |
| Story_003 | Foto kiezen en tonen | Toevoegen, Home, Mijn ratings |
| Story_004 | Foto maken | Toevoegen (alleen Android) |
| Story_005 | Locatie | Toevoegen, Home, Mijn ratings |
| Story_006 | QR-code tonen en scannen | Groepsdetail, Groepen, nieuw scanscherm |
| Story_007 | Offline melding | Alle schermen |
| Story_008 | Gebruikersnaam wijzigen | Profiel |
| Story_009 | Account verwijderen | Profiel |
| Story_010 | Privacyverklaring | Nieuw scherm, links op registreren en Profiel |

**Geen ontwerp nodig:** Story_001 (login bewaren) en Story_011 (code opruimen) veranderen niets aan het uiterlijk. Story_002 (veilige zones) houdt de lay-out gelijk en wordt centraal in `Screen` opgelost.

## 2. Geldt voor elk scherm

- **Opbouw:** `Screen padding="lg"` met daarin `Stack gap="lg"`, zoals nu.
- **Eén limegroene hoofdknop per keuze** (`StyledButton` primary). Andere knoppen zijn `secondary`.
- **Foutmelding:** `Text` in `error`, vlak bij de knop of het veld waar het misging. Uitzondering: op de limegroene kaart is de tekst `onAccent` met ⚠, zoals nu.
- **Gelukt:** `Toast` van 3 seconden, zoals nu.
- **Schermlezer:** nieuwe foutmeldingen en statusteksten worden vanzelf voorgelezen (`accessibilityLiveRegion="polite"`).
- **Contrast:** gebruik `textMuted` niet voor tekst die de gebruiker moet lezen (3,0 op 1). Alle combinaties in dit ontwerp halen minstens 5,4 op 1.
- **Grotere tekst:** geen vaste hoogte rond tekst. Knoppen en balken groeien mee.
- **testID's:** bestaande testID's blijven, want Cypress steunt erop.

### Nieuwe componenten

| Component | Waarom geen bestaand component past |
| --- | --- |
| `src/components/OfflineBanner.tsx` | `Toast` zweeft onderaan over de inhoud. De balk staat bovenaan en duwt de inhoud omlaag |
| `src/components/LocationRow.tsx` | Dezelfde regel (icoon, plaatsnaam, "Open in kaart") komt terug in `FeedCard` en `RatingCard`, telkens in twee varianten. Opgebouwd uit `Row`, `Icon`, `Text` en `TextLink` |

### Kleine uitbreidingen, allemaal optioneel

| Component | Uitbreiding | Voor |
| --- | --- | --- |
| `StyledButton` | `disabled`, ook doorgegeven aan de schermlezer | Story_009 |
| `StyledButton` | variant `danger`: vlak in `error`, tekst in `onAccent` | Story_009 |
| `StyledButton` | `accessibilityLabel`, standaard gelijk aan `label` | Story_008 |
| `PhotoBox` | `accessibilityLabel` voor de foto | Story_003 |
| `PhotoBox` | `onError`, voor een foto die niet laadt | Story_003 |
| `primitives/Text` | `accessibilityRole`, om een titel als kop aan te duiden | Story_010 |

---

## 3. Foto en locatie

### Story_003 en Story_004: foto bij een rating

**Scherm:** `app/(app)/toevoegen.tsx`, tussen de score en de review. Daar staat de foto ook in wireframe 4.

Afwijking van het wireframe: daar staat één fototegel naast de review. De stories vragen twee knoppen, en die passen niet leesbaar naast de review op 360 px. Ze staan daarom onder elkaar, over de volle breedte.

**Layout zonder foto**

1. `Text` lg, medium, `textSecondary`: "Foto (optioneel)"
2. `StyledButton` secondary: "Maak foto" (niet op web)
3. `StyledButton` secondary: "Kies uit galerij"

**Layout met foto**

1. Dezelfde titel
2. `PhotoBox` met `aspectRatio` 4/3, dezelfde uitsnede als in de feed
3. Het locatieblok van Story_005
4. `StyledButton` secondary: "Verwijder foto"
5. `Text` sm, `textSecondary`: "Een nieuwe foto vervangt deze."
6. Dezelfde knoppen "Maak foto" en "Kies uit galerij"

**Layout in de lijsten**

| Plaats | Met foto | Zonder foto |
| --- | --- | --- |
| `FeedCard` (Home) | Bestaat al: foto 4/3 met de score erop | Bestaat al |
| `RatingCard`, variant `row` | `PhotoBox size={52}` op de plaats van het biericoon | Biericoon, zoals nu |
| `RatingCard`, variant `hero` | `PhotoBox` 4/3 tussen de regel met #1 en de score, en de biernaam | Zoals nu |

De #1 en de score staan bij `hero` niet op de foto. Zo blijven ze leesbaar bij een lichte foto.

**Teksten**

| Situatie | Tekst |
| --- | --- |
| Galerij geweigerd | "Geen toegang tot je foto's. Je kan je rating ook zonder foto posten." |
| Camera geweigerd | "Geen toegang tot je camera. Kies een foto uit je galerij of post zonder foto." |
| De app kan niet meer vragen | Dezelfde tekst, met de knop "Open instellingen" |
| Foto openen mislukt | "Deze foto kon niet geopend worden. Kies een andere foto." |
| Upload mislukt | "Je foto kon niet geüpload worden. Je rating is nog niet gepost. Controleer je internet en probeer opnieuw." |

**Toestanden**

- **Leeg:** de twee knoppen. Geen uitleg nodig, want de foto is optioneel.
- **Laden:** tijdens het posten toont "Post rating" de bestaande `Spinner`. Dat geldt voor de upload en het opslaan samen.
- **Fout:** upload mislukt staat boven "Post rating" (`rating-error`). Alles blijft ingevuld. Foto openen mislukt staat onder de fotoknoppen.
- **Geweigerd:** een `Card` onder de fotoknoppen met de tekst hierboven. Kan de app niet meer vragen, dan staat daarin ook `StyledButton` secondary "Open instellingen". De knoppen blijven bruikbaar. De melding verdwijnt zodra er een foto is of de gebruiker opnieuw kiest.
- **Geannuleerd:** er verandert niets en er verschijnt geen melding.
- **Offline:** een foto kiezen of maken werkt gewoon. Posten: zie Story_007.
- **Foto laadt niet in een lijst:** toon de kaart alsof er geen foto is, zonder foutmelding.

**Toegankelijkheid**

- Voorbeeld: "Voorbeeld van je foto". In een lijst: "Foto van [biernaam]". Rol `image`.
- Focusvolgorde: score, foto, locatie, "Verwijder foto", fotoknoppen, review.
- Na het toevoegen hoort de gebruiker "Foto toegevoegd", na het verwijderen "Foto verwijderd".
- testID's: `photo-camera`, `photo-gallery`, `photo-preview`, `photo-remove`, `photo-denied`, `photo-settings`, `photo-error`.

**Ontwerpprincipes**

- **Intuïtieve acties:** de knoppen zeggen letterlijk wat ze doen.
- **Progressive disclosure:** het voorbeeld, "Verwijder foto" en de locatie verschijnen pas als er een foto is.
- **Feedback:** het voorbeeld toont meteen dat de foto toegevoegd is.
- **Performantie:** de foto wordt verkleind vóór de upload, zodat posten ook met een trage verbinding lukt.
- **Touch-vriendelijkheid:** alle knoppen zijn minstens 52 hoog en over de volle breedte aan te tikken.

### Story_005: locatie bij een foto

**Scherm:** `app/(app)/toevoegen.tsx`, onder het voorbeeld van de foto. Daarnaast in `FeedCard` en `RatingCard`.

**Layout in het formulier:** één `Card`, die alleen bestaat als er een foto is. Links `Icon` `location-outline` in `accent`, rechts de tekst, daaronder de knop.

| Toestand | Tekst | Knop |
| --- | --- | --- |
| Nog geen toestemming | **"Je groep ziet waar je bent."** "Je groep kan de exacte plek op een kaart openen. Wil je dat niet? Post dan gewoon verder." | "Locatie toevoegen" (secondary). Pas na deze tik vraagt Android of de browser toestemming |
| Ophalen | "Locatie ophalen…" met `Spinner` in `accent` | Geen |
| Gevonden | **"[Plaatsnaam]"** "Je groep ziet waar je bent. Na het posten kan je de locatie niet meer verwijderen." | "Verwijder locatie" (secondary) |
| Gevonden, geen plaatsnaam | **"Locatie toegevoegd"** met dezelfde tweede zin | "Verwijder locatie" |
| Verwijderd | "Geen locatie bij deze foto." | Geen |
| Geweigerd | "Geen toegang tot je locatie. Je kan gewoon posten zonder locatie. Toch delen? Sta locatie toe in je instellingen." | Geen |
| Gps uit of time-out | "We vinden je locatie niet. Je kan gewoon posten zonder locatie." | Geen |

- Is er al toestemming, dan begint het blok meteen bij "Ophalen".
- Bij een nieuwe foto begint het blok opnieuw. Verdwijnt de foto, dan verdwijnt het blok.
- Tikt de gebruiker op "Post rating" tijdens het ophalen, dan wacht de app niet en post ze zonder locatie. Zo wordt er nooit een locatie gedeeld die de gebruiker nog niet zag (keuze K1).

**Layout in de lijsten:** `LocationRow` over de volle breedte van de kaart, onder de tekst.

- `Icon` `location-outline` in `textSecondary`, dan de plaatsnaam (`textSecondary`, maximaal 2 regels), rechts `TextLink` "Open in kaart".
- Zonder plaatsnaam staat er "Locatie", met dezelfde link.
- Zonder locatie is er geen regel en blijft de kaart zoals nu.
- Kan er geen kaart openen: "De kaart kon niet geopend worden." in `error`, onder de regel.

**Overige toestanden**

- **Leeg:** zonder foto is er geen blok.
- **Offline:** lukt het ophalen niet, dan geldt de tekst van "Gps uit of time-out". Is er wel een plek maar geen plaatsnaam, dan staat er "Locatie toegevoegd".

**Toegankelijkheid**

- Elke nieuwe toestand wordt voorgelezen, zodat "Locatie ophalen…" en het resultaat niet gemist worden.
- "Open in kaart" heeft rol `link` en is 48 hoog. De plaatsnaam wordt er net voor gelezen.
- testID's: `location-status`, `location-add`, `location-remove`. In de lijsten: `feed-card-location`, `rating-card-location` en dezelfde naam met `-open` voor de link.

**Ontwerpprincipes**

- **Helderheid en eenvoud:** er is één vast blok dat altijd de huidige toestand toont, met hoogstens één knop.
- **Feedback:** de gebruiker ziet of de locatie opgehaald, toegevoegd of niet gevonden is.
- **Progressive disclosure:** de vraag om toestemming komt pas als er een foto is.
- **Touch-vriendelijkheid:** een locatie is vóór het posten met één tik te verwijderen, want daarna kan het niet meer.

---

## 4. Groepen

### Story_006: groep joinen met een QR-code

#### A. QR-code tonen

**Scherm:** `app/(app)/groepen/[id].tsx`, in de bestaande kaart met stippellijn, op Android en web.

**Layout**

1. Bestaande rij: "Nodig vrienden uit met", de code en "Kopieer"
2. De QR-code, gecentreerd, 240 breed inclusief de rand
3. `Text` sm, `textSecondary`: "Laat vrienden deze QR-code scannen bij Groepen in de Android-app, of laat ze de code intypen." Dit vervangt de huidige zin

De blokjes zijn `background` op een vlak in `text`. De lichte rand is minstens 4 blokjes breed, anders scant de code slecht.

**Toestanden**

- **Laden en fout:** de bestaande skeletons en "Groep niet gevonden".
- **Leeg:** n.v.t., elke groep heeft een code.
- **Geweigerd:** n.v.t., tonen vraagt geen toestemming.
- **Offline:** is de groep al geladen, dan blijft de QR-code staan.

**Toegankelijkheid:** rol `image`, label "QR-code om lid te worden van [groepsnaam]". De code staat er ook als tekst. testID `group-qr`.

**Ontwerpprincipes**

- **Helderheid en eenvoud:** code en QR-code staan samen in één kaart, zonder extra tik.
- **Toegankelijkheid:** donker op licht geeft het hoogste contrast, voor de camera en voor het oog.

#### B. Scanner openen

**Scherm:** `app/(app)/groepen/index.tsx`, onderaan in de limegroene kaart "Code gekregen?". Niet op web.

- `StyledButton` dark, volle breedte: "Scan QR-code". testID `scan-qr-button`.
- Op Android wordt de zin in de kaart: "Typ hem hier of scan de QR-code." Op web blijft "Typ hem hier en je zit erin."

**Toestanden:** n.v.t., de knop opent alleen het scanscherm. Het intypen blijft zoals nu.

**Ontwerpprincipes**

- **Consistentie:** typen en scannen staan in dezelfde kaart en gebruiken dezelfde donkere knop.
- **Touch-vriendelijkheid:** de knop is 52 hoog en gebruikt de volle breedte van de kaart.

#### C. Scannen en bevestigen

**Scherm:** nieuw, `app/(app)/groepen/scan.tsx`. Geen tab. Wie op web deze URL opent, komt op Groepen.

**Layout tijdens het scannen**

1. `ScreenHeader`: "QR-code scannen", met sluitknop "Sluiten"
2. `Text` in `textSecondary`: "Richt je camera op de QR-code van je vriend."
3. Camerabeeld dat de resterende ruimte vult, met radius 24 zoals een kaart
4. `StyledButton` secondary: "Code intypen", die teruggaat naar Groepen

Dit scherm scrolt niet tijdens het scannen. In de andere toestanden wel, voor grote tekst.

**Layout na een scan:** de camera stopt en een `Card highlighted` komt op haar plaats.

| Toestand | Tekst | Knoppen |
| --- | --- | --- |
| Geldige code | **"Code herkend"**, de code in `accent` (xl, met spaties zoals op het groepsdetail), "Wil je lid worden van deze groep?" | "Join groep" (primary), "Annuleren" (secondary) |
| Bezig met joinen | Zelfde kaart | "Join groep" toont de `Spinner`, "Annuleren" is weg |
| Niet van Bierapp | **"Geen QR-code van Bierapp"** "Scan de QR-code die je vriend bij zijn groep ziet." | "Opnieuw scannen" (primary), "Code intypen" (secondary) |
| Joinen mislukt | **"Joinen mislukt"** en de melding van `joinGroupByCode` in `error` | "Opnieuw scannen" (primary), "Code intypen" (secondary) |

- **Gelukt of al lid:** terug naar Groepen, met de bestaande toast: "Je bent lid van [groep]! 🍻" of "Je bent al lid van [groep].".
- **Annuleren:** terug naar Groepen. Terug naar de camera zou dezelfde code meteen opnieuw herkennen.
- **Na een fout** is er geen knop om dezelfde scan opnieuw te proberen: één scan geeft hoogstens één poging (BR-20).
- **Onbekende code:** de huidige melding zegt "overtypte", en dat klopt niet bij scannen. Nieuwe tekst voor beide wegen: "Deze code bestaat niet. Controleer de code en probeer opnieuw."

**Overige toestanden**

- **Leeg:** n.v.t., het camerabeeld is de beginstand.
- **Laden:** `Spinner` in `accent` terwijl de toestemming gecontroleerd wordt.
- **Camera start niet:** `EmptyState` "De camera start niet", "Sluit andere apps die de camera gebruiken, of typ de code in.", met de knop "Code intypen".
- **Geweigerd:** `EmptyState` "Geen toegang tot je camera", "Zonder camera kan je geen QR-code scannen. Je kan de code van 6 tekens wel intypen." Knoppen:
  - "Code intypen" (primary)
  - "Camera toestaan" (secondary), alleen als de app nog mag vragen. Mag dat niet meer, dan zegt de uitleg ook: "Toch scannen? Sta de camera toe in je instellingen."
- **Offline:** scannen werkt, joinen niet. Dan geldt "Joinen mislukt", met de bestaande tekst over de internetverbinding.

**Toegankelijkheid**

- Camerabeeld: "Camerabeeld, zoekt een QR-code".
- Het resultaat van een scan wordt voorgelezen, want een blinde gebruiker ziet de camera niet stoppen. De code wordt per teken gelezen.
- Focusvolgorde: sluiten, uitleg, camera, "Code intypen". Na een scan: titel, code, vraag, knoppen.
- testID's: `scan-close`, `scan-type-code`, `scan-code`, `scan-confirm`, `scan-cancel`, `scan-error`, `scan-again`, `scan-denied`.

**Ontwerpprincipes**

- **Intuïtieve acties:** scannen werkt zoals in andere apps, richten is genoeg.
- **Feedback:** elke scan geeft meteen een resultaat, ook als de code niet van Bierapp is.
- **Consistentie:** joinen via QR geeft dezelfde melding als intypen.
- **Touch-vriendelijkheid:** de knoppen zijn 52 hoog, en lid worden vraagt een bevestiging.

---

## 5. Betrouwbaar op café

### Story_007: melding zonder internet

**Scherm:** `app/_layout.tsx`, boven elk scherm, dus ook op login, het scanscherm en de privacyverklaring. De groepen en de controles bij het posten staan in `app/(app)/toevoegen.tsx`, verderop in deze story.

**Layout:** `OfflineBanner`, over de volle breedte, onder de statusbalk.

- Vlak in `warning`, `Icon` `cloud-offline-outline` en `Text` sm medium in `onAccent`. Mag over 2 regels lopen.
- De balk duwt de inhoud omlaag en bedekt niets. Geen knop en geen kruisje.
- De ruimte achter de statusbalk blijft `background`, want de witte systeemiconen zijn niet leesbaar op `warning`.
- Is de balk zichtbaar, dan houdt `Screen` geen extra ruimte vrij voor de statusbalk. Anders staat die ruimte er dubbel (Story_002, AC2).

**Teksten**

| Situatie | Tekst |
| --- | --- |
| Balk | "Geen internet. Je ziet misschien oude gegevens." |
| Posten zonder internet | "Geen internet. Je rating is niet gepost, maar alles staat er nog. Probeer opnieuw als je weer verbinding hebt." |

**Toestanden**

- **Onbekend bij het opstarten:** geen balk.
- **Offline:** de balk is zichtbaar en alles blijft bruikbaar. De fout bij posten staat boven "Post rating" (`rating-error`). Bier, score, foto, locatie, review, café en groepen blijven staan.
- **Terug online:** de balk verdwijnt. Home, Mijn ratings en Groepen laden één keer opnieuw, terwijl de oude inhoud zichtbaar blijft. Alleen een scherm dat nog leeg was, toont skeletons. Is Toevoegen in beeld, dan laden daar de groepen opnieuw.
- **Fout bij het herladen:** bestaand gedrag.
- **Leeg en geweigerd:** n.v.t., de balk heeft geen inhoud van de gebruiker en vraagt geen toestemming.

**Toegankelijkheid:** rol `alert`, wordt voorgelezen zonder de focus te verplaatsen. Het icoon wordt overgeslagen. testID `offline-banner`.

#### Groepen laden op Toevoegen

**Plaats:** onderaan het formulier, onder het café. De groepen laden telkens als het scherm in beeld komt en als de verbinding terug is.

| Toestand | Wat de gebruiker ziet |
| --- | --- |
| Laden, nog geen groepen op het scherm | `Spinner` in `accent` met "Je groepen laden…" in `textSecondary` |
| Fout, nog geen groepen op het scherm | "Je groepen konden niet geladen worden." in `error`, met `StyledButton` secondary "Opnieuw proberen" |
| Geladen, minstens één groep | "Deel met" en per groep een `ChoiceChip`. Alle groepen staan standaard aan |
| Geladen, geen groep | "Je zit nog in geen groep. Deze rating is alleen voor jou zichtbaar." |

- **Opnieuw laden met groepen op het scherm:** ze blijven staan, met de keuze van de gebruiker. Mislukt het, dan komt er geen melding.
- **Opnieuw laden zonder groep:** het scherm toont weer "Laden", want de gebruiker kan intussen lid geworden zijn.
- **"Geen groep" staat er alleen als dat zeker is**, dus nooit tijdens het laden, na een fout of na een verlopen sessie.
- **Schermlezer:** de fout wordt vanzelf voorgelezen.
- **testID's:** `share-groups-loading`, `share-groups-error`, `share-groups-retry` en `group-chip-[id]`.

#### Controles voor het posten

"Post rating" blijft altijd aan te tikken, behalve tijdens het posten. Klopt er iets niet, dan wordt er niets gepost en blijft alles ingevuld. De melding staat boven "Post rating" (`rating-error`) en wordt voorgelezen. Er is hoogstens één melding, volgens deze volgorde:

| # | Situatie | Tekst |
| --- | --- | --- |
| 1 | Geen bier gekozen | "Kies eerst een bier." |
| 2 | Geen score | "Geef een score van 1 tot 5 sterren." |
| 3 | "Nieuw café" staat nog open | "Je nieuwe café is nog niet toegevoegd. Tik op "Gebruik dit café" of op "Annuleren" en post dan opnieuw." |
| 4 | Er staat tekst in het zoekveld van het café, maar er is geen café gekozen | "Je hebt nog geen café gekozen. Kies er een uit de lijst, voeg het toe of maak het zoekveld leeg, en post dan opnieuw." |
| 5 | De groepen zijn nog niet geladen, of het laden mislukte | "Je groepen zijn nog niet geladen. Je rating is niet gepost, maar alles staat er nog. Probeer opnieuw als je groepen er staan." |

Controles 3, 4 en 5 voorkomen dat een rating stil zonder café of zonder groep bewaard wordt. Dat is achteraf niet te herstellen. Een leeg zoekveld, of een veld met alleen spaties, betekent bewust "geen café" en houdt niets tegen.

**Wanneer de melding verdwijnt**

- **Elke melding:** bij een nieuwe tik op "Post rating" en bij het sluiten van het scherm.
- **De twee cafémeldingen (3 en 4) ook** zodra ze niet meer kloppen:
  - een café uit de lijst gekozen;
  - "Nieuw café toevoegen" geopend;
  - "Gebruik dit café" getikt, met naam en stad ingevuld;
  - "Annuleren" getikt bij "Nieuw café";
  - het zoekveld leeggemaakt.
- **Ze blijven staan** bij het verder typen in het zoekveld, en als "Gebruik dit café" een naam of stad mist.
- Deze acties wissen alleen een cafémelding. Een andere melding, zoals "Kies eerst een bier.", blijft staan.

**"Annuleren" bij "Nieuw café"** maakt ook het zoekveld leeg. Anders zou de oude tekst het posten blijven tegenhouden.

**Ontwerpprincipes**

- **Feedback:** de gebruiker weet waarom gegevens oud zijn of posten mislukt, en wat hij eerst nog moet doen.
- **Helderheid en eenvoud:** één smalle balk zonder knoppen, zodat raten niet onderbroken wordt.
- **Performantie:** alleen het zichtbare scherm laadt opnieuw, één keer.

---

## 6. Account en privacy

### Profiel in zijn geheel

**Scherm:** `app/(app)/profiel.tsx`. Van boven naar onder:

1. `Avatar`, gebruikersnaam en e-mail (bestaat)
2. Knop "Wijzig" (Story_008)
3. `Card` met `MenuRow` "Privacyverklaring" (Story_010), `Divider` en `MenuRow` "Uitloggen" (bestaat)
4. Aparte `Card` met `MenuRow danger` "Account verwijderen" (Story_009)

"Account verwijderen" staat apart van "Uitloggen", want beide zijn rood en een verkeerde tik is snel gebeurd. De andere onderdelen van wireframe 8 (cijfers, favoriete stijl, profielfoto, wachtwoord) horen niet bij deze stories.

### Story_008: gebruikersnaam wijzigen

**Layout**

- **Tonen:** `StyledButton` secondary "Wijzig", gecentreerd onder het e-mailadres.
- **Wijzigen:** op de plaats van de knop komt een `Card highlighted`, zoals bij "Nieuwe groep":
  1. `Text` lg, display: "Gebruikersnaam wijzigen"
  2. `InputField` "Gebruikersnaam", ingevuld met de huidige naam
  3. `Text` sm, `textSecondary`: "3 tot 30 tekens. Je vrienden zien deze naam."
  4. `StyledButton` primary: "Opslaan"
  5. `StyledButton` secondary: "Annuleren"

Beperk het veld niet tot 30 tekens. Anders wordt een te lange naam stil afgeknipt en ziet de gebruiker de melding nooit.

**Teksten**

| Situatie | Tekst |
| --- | --- |
| Gelukt (`Toast`) | "Je gebruikersnaam is aangepast." |
| Te kort of te lang | "Je gebruikersnaam moet 3 tot 30 tekens lang zijn." (bestaat al bij registreren) |
| Bezet | "Deze gebruikersnaam is al in gebruik." |
| Andere fout of offline | "Je gebruikersnaam kon niet aangepast worden. Controleer je internet en probeer opnieuw." |

**Toestanden**

- **Laden:** "Opslaan" toont de `Spinner`.
- **Fout:** onder het veld, via `error` van `InputField`. De ingetypte naam blijft staan, de oude naam blijft gelden.
- **Leeg:** een leeg veld geeft de melding over de lengte.
- **Geweigerd:** n.v.t., er is geen toestemming nodig.
- **Offline:** zie "Andere fout of offline".

**Toegankelijkheid**

- "Wijzig" krijgt het label "Wijzig gebruikersnaam", want "Wijzig" alleen zegt een schermlezer te weinig.
- testID's: `username-edit`, `profile-username-input`, `username-save`, `username-cancel`, `profile-toast`.

**Ontwerpprincipes**

- **Progressive disclosure:** het veld verschijnt pas na "Wijzig".
- **Intuïtieve acties:** de huidige naam staat al ingevuld, zodat een typfout snel hersteld is.
- **Consistentie:** dezelfde kaart en knopvolgorde als bij een nieuwe groep.
- **Personalisatie:** de gebruiker kiest zelf hoe Home hem aanspreekt en hoe vrienden hem zien.

### Story_009: account verwijderen

**Layout van de bevestiging:** na een tik op "Account verwijderen" vervangt de bevestiging de hele inhoud van Profiel. Ze begint bovenaan. Zo staat de uitleg zeker in beeld en is "Uitloggen" niet per ongeluk aan te tikken.

1. `Text` xl, bold, in `error`: "Account verwijderen?"
2. `Text`: "Dit is definitief. Je kan je account niet herstellen."
3. `Card` met **"Dit verdwijnt"**:
   - "Je account, e-mailadres en gebruikersnaam"
   - "Al je ratings, met reviews, foto's en locaties"
   - "Je plaats in je groepen"
   - "Groepen waar je alleen in zit"
4. `Card` met **"Dit blijft"**:
   - "Groepen met andere leden. Was jij de maker, dan wordt het lid dat er het langst in zit de nieuwe maker."
   - "Bieren en cafés die je toevoegde, zonder je naam"
5. `InputField` "Typ VERWIJDER om te bevestigen", met `autoCapitalize="characters"`
6. `StyledButton` danger: "Verwijder mijn account", uitgeschakeld tot er precies VERWIJDER staat
7. `StyledButton` secondary: "Annuleren"

**Teksten**

| Situatie | Tekst |
| --- | --- |
| Bezig | "Je account wordt verwijderd. Sluit de app niet." |
| Foto's verwijderen mislukt | "Niet al je foto's konden verwijderd worden. Controleer je internet en probeer opnieuw." |
| Account verwijderen mislukt na de foto's | "Je foto's zijn verwijderd, maar we weten niet zeker of je account weg is. Probeer opnieuw." |

Geen van beide fouten zegt dat het account nog bestaat. Viel de verbinding bij een vorige poging weg vóór het antwoord, dan kan het al verwijderd zijn. Opnieuw proberen is veilig.

**Toestanden**

- **Leeg of iets anders getypt:** de rode knop blijft uitgeschakeld.
- **Laden:** de rode knop toont de `Spinner`, de tekst "Bezig" staat erboven en "Annuleren" is weg.
- **Fout:** boven de rode knop. VERWIJDER blijft staan, zodat opnieuw proberen één tik is.
- **Annuleren, of een andere tab openen:** de bevestiging sluit en het veld is weer leeg.
- **Gelukt:** het loginscherm. Er is geen aparte melding.
- **Geweigerd:** n.v.t., er is geen toestemming nodig.
- **Offline:** de fout bij de foto's. De app begint dan niet aan het verwijderen van het account.

**Toegankelijkheid**

- De titel is een kop en krijgt de focus als de bevestiging opent.
- Een uitgeschakelde knop wordt als "uitgeschakeld" voorgelezen. Het label van het veld zegt wat er moet gebeuren.
- Het gevaar staat ook in woorden, niet alleen in de rode kleur.
- testID's: `delete-account-button`, `delete-confirm-input`, `delete-confirm-button`, `delete-cancel`, `delete-error`.

**Ontwerpprincipes**

- **Touch-vriendelijkheid:** een kritieke actie vraagt een bewuste bevestiging en kan niet door één verkeerde tik gebeuren.
- **Helderheid en eenvoud:** twee korte lijsten zeggen wat verdwijnt en wat blijft.
- **Feedback:** bij een fout leest de gebruiker wat er mislukte en wat hij kan doen. De app belooft niets wat ze niet zeker weet.
- **Progressive disclosure:** de uitleg en het veld verschijnen pas als de gebruiker wil verwijderen.

### Story_010: privacyverklaring

**Scherm:** nieuw, `app/privacy.tsx`, buiten `(app)`, zodat het zonder login werkt.

**Links ernaartoe**

- **Registreren** (`app/login.tsx`): `TextLink` onder "Account maken" en boven "Al een account?", met prefix "Lees onze" en label "privacyverklaring". Niet bij inloggen.
- **Profiel:** `MenuRow` "Privacyverklaring".

**Layout**

1. `ScreenHeader` "Privacy", met pijl `chevron-back` en label "Terug"
2. `Text` xl: "Privacyverklaring"
3. Per onderdeel een `Stack gap="sm"`: titel in `Text` lg display, daaronder gewone `Text`. Geen kaarten, dat leest rustiger

**Terugknop**

- Vanaf registreren terug naar **registreren**, niet naar inloggen. Vanaf Profiel terug naar Profiel. Ook met de Android-terugknop.
- Rechtstreeks geopend op web: naar Profiel als de gebruiker ingelogd is, anders naar login.
- Let op bij het bouwen: `app/_layout.tsx` gebruikt `Slot`. Login wordt daardoor opnieuw opgebouwd en begint standaard bij inloggen.

**Tekst**

> **Kort**
> Bierapp is een schoolproject. We gebruiken je gegevens alleen om de app te laten werken. We verkopen niets en tonen geen reclame.
>
> **Welke gegevens we bewaren**
> • Je e-mailadres en wachtwoord, om in te loggen. Je wachtwoord wordt versleuteld bewaard.
> • Je gebruikersnaam.
> • Je ratings: bier, score, review, café en datum.
> • Je foto's, als je die toevoegt. Verborgen locatiegegevens in het fotobestand bewaren we niet.
> • Je locatie, alleen als je die bij een foto toevoegt. We halen ze één keer op, nooit op de achtergrond.
> • Je groepen en wanneer je lid werd.
>
> **Wie ziet wat**
> • Je e-mailadres zie alleen jij.
> • Je gebruikersnaam zien de leden van je groepen.
> • Een rating, met foto en locatie, zie jij en zien de groepen die je kiest. Kies je geen groep, dan zie alleen jij ze.
> • Wie later lid wordt van een groep, ziet ook oudere ratings van die groep.
> • Een link naar een foto werkt hoogstens 1 uur.
>
> **Camera**
> We gebruiken je camera alleen om een foto te maken of een QR-code te scannen. Bij het scannen bewaren we geen beeld.
>
> **Waar je gegevens staan**
> Supabase verwerkt en bewaart je gegevens voor ons, in Frankfurt, Duitsland (EU). Je login staat ook op je toestel, tot je uitlogt.
> Om een plaatsnaam te vinden, gebruikt de app de plaatsnaamdienst van je toestel. Die krijgt dan je coördinaten. Tik je op "Open in kaart", dan krijgt je kaartapp de plek.
>
> **Hoe lang we ze bewaren**
> Tot je je account verwijdert. Een locatie kan je weghalen vóór je de rating post. Daarna verdwijnt ze alleen als je je account verwijdert.
>
> **Alles verwijderen**
> Ga naar Profiel, tik op "Account verwijderen" en typ VERWIJDER. Je account, ratings, foto's en locaties verdwijnen dan. Groepen met andere leden blijven bestaan. Bieren en cafés die je toevoegde, blijven ook bestaan, zonder je naam.
>
> **Vragen?**
> Mail naar loic.bruyninckx@gmail.com.

Elke zin moet kloppen met de gebouwde code (Story_010, AC5). Kijk bij het bouwen vooral na:

- welke dienst de plaatsnaam zoekt, op Android en op web;
- of de foto-link echt na 1 uur vervalt;
- of het fotobestand geen gps-gegevens meer bevat.

**Toestanden**

- **Leeg, laden, fout en geweigerd:** n.v.t., de tekst zit in de app.
- **Offline:** volledig leesbaar, met de offline balk erboven.

**Toegankelijkheid**

- De titel en tussentitels hebben de rol `header`, zodat een schermlezer erdoor kan springen.
- Tekst is minstens maat md en mag meegroeien. Het scherm scrolt.
- `TextLink` is 48 hoog, `MenuRow` 60.
- testID's: `privacy-link` (registreren), `privacy-row` (Profiel), `privacy-screen`, `privacy-back`.

**Ontwerpprincipes**

- **Helderheid en eenvoud:** korte zinnen onder duidelijke tussentitels, zodat je snel vindt wat je zoekt.
- **Toegankelijkheid:** koppen, hoog contrast en ondersteuning voor grotere tekst helpen bij een lange tekst.
- **Consistentie:** dezelfde kop met ronde knop als op andere schermen.

---

## 7. Controle tegen de acceptatiecriteria

Alleen criteria die de gebruiker op het scherm ziet. De rest hoort bij het bouwen en testen.

| Story | Zichtbare criteria | Waar in dit ontwerp |
| --- | --- | --- |
| Story_003 | AC1, AC2, AC6, AC7, AC8, AC10 | Foto: layout, teksten, toestanden |
| Story_004 | AC1 tot AC5 | Foto: layout met en zonder foto, geweigerd |
| Story_005 | AC1 tot AC7, AC9 | Locatie: tabel met toestanden en lijsten |
| Story_006 | AC1 tot AC9 | QR: A, B en C |
| Story_007 | AC1 tot AC4, AC7 | Offline: balk en toestanden, groepen laden en controles voor het posten |
| Story_008 | AC1, AC3, AC4, AC5 | Gebruikersnaam: teksten en toestanden |
| Story_009 | AC1, AC2, AC3, AC7, AC8 | Verwijderen: bevestiging en teksten |
| Story_010 | AC1 tot AC4, AC6 | Privacy: links, terugknop en tekst |

## 8. Keuzes en beslissingen

De stories laten deze keuzes open. Loïc keurde ze goed op 22 december 2026.

| ID | Keuze | Waarom |
| --- | --- | --- |
| K1 | Posten wacht niet op een locatie die nog geladen wordt. De rating wordt dan zonder locatie gepost | Raten blijft snel, en er wordt niets gedeeld wat de gebruiker nog niet zag |
| K2 | Zonder toestemming is er een knop "Locatie toevoegen", in plaats van meteen de vraag van Android | De gebruiker leest eerst de uitleg en beslist dan |
| K3 | De melding bij een onbekende groepscode krijgt een nieuwe tekst, ook bij het intypen | "Overtypte" klopt niet na een scan |
| K4 | De bevestiging voor het verwijderen vervangt tijdelijk de inhoud van Profiel | De uitleg staat zeker in beeld |

**Beslist:** OQ-02, het contactadres in de privacyverklaring is loic.bruyninckx@gmail.com (Loïc, 22 december 2026). Dit vervangt het invulveld `[CONTACTADRES]` uit `stories.md` en `taak-6c.md`.

# Design: bierapp-native

- **Datum:** 22 december 2026
- **Status:** goedgekeurd door Loïc op 22 december 2026
- **Bijgewerkt:** 23 december 2026, gelijkgezet met de gebouwde code na de code review (N25, N33, N34, N36 en N37). 28 december 2026: hoofdstuk 7 toegevoegd voor Story_012 tot Story_015 en hoofdstuk 8 voor Story_016 en Story_017, en hoofdstuk 9 voor Story_018 tot Story_027, op vraag van Loïc. 29 december 2026: hoofdstuk 12 toegevoegd voor Story_028, Story_029 en de inlogpagina, achteraf beschreven na de bouw. De goedkeuring hierboven geldt niet voor dat hoofdstuk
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
| Story_012 | Akkoord met de privacyverklaring | Registreren |
| Story_013 | Privacyverklaring nagekeken, met versiedatum | Privacy |
| Story_014 | Instellingen en zwart-witte weergave | Nieuw scherm Instellingen, tandwiel op Profiel, alle schermen |
| Story_015 | Nederlands, Frans en Engels | Login, registreren, Instellingen, alle schermen |
| Story_016 | Profielfoto | Profiel, Home, groepsdetail, Privacy |
| Story_017 | Groepsbanner | Groepsdetail, Groepen, Privacy |
| Story_018 | Commentaar inklappen | Home, groepsdetail, Mijn ratings, café, topbier |
| Story_019 | Na het opslaan naar Home | Toevoegen, Home |
| Story_020 | Pijl bij de toppers | Home |
| Story_021 | Café van de hotspot | Nieuw scherm Café |
| Story_022 | Feeds in stukken | Home, groepsdetail, Mijn ratings |
| Story_023 | Rating in detail | Detailscherm |
| Story_024 | Wie ratete een topper | Nieuw scherm Topbier |
| Story_025 | Likes | Alle feeds, detailscherm, Privacy, account verwijderen |
| Story_026 | Uitleg | Nieuw scherm Uitleg, Instellingen, Privacy |
| Story_027 | Profiel via Instellingen | Instellingen, Profiel |
| Story_028 | Korter groepsscherm (achteraf beschreven, hoofdstuk 12) | Groepsdetail |
| Story_029 | Periode op Home en kleine verbeteringen (achteraf beschreven, hoofdstuk 12) | Home, groepsdetail, Mijn ratings, café, topbier, detailscherm, Toevoegen |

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

1. `Text` lg, medium, `textSecondary`: "Foto (optioneel)". Sinds 29 december 2026 "Foto", zie Story_029 in hoofdstuk 12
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

> **Vervangen op 29 december 2026:** de kaart staat eerst dicht en opent met "Toevoegen". De QR-code is 200 breed in plaats van 240. Zie Story_028 in hoofdstuk 12.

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

1. Tandwiel naar Instellingen (Story_014, hoofdstuk 7)
2. `Avatar` met de profielfoto of de eerste letter, en de knop "Foto toevoegen" of "Foto wijzigen" (Story_016, hoofdstuk 8)
3. Gebruikersnaam, e-mail en de knop "Wijzig" (Story_008)
4. Alleen na een tik: de kaart om de foto of de naam te wijzigen, nooit allebei
5. `Card` met `MenuRow` "Privacyverklaring" (Story_010), `Divider` en `MenuRow` "Uitloggen" (bestaat)
6. Aparte `Card` met `MenuRow danger` "Account verwijderen" (Story_009)

"Account verwijderen" staat apart van "Uitloggen", want beide zijn rood en een verkeerde tik is snel gebeurd. De andere onderdelen van wireframe 8 (cijfers, favoriete stijl, wachtwoord) horen niet bij deze stories.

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

**Later aangepast:** de zin over Frankfurt is voorzichtiger geworden, want alleen de regio van de database is nagekeken (N48 in `code-review.md`). In de app staat nu: "Supabase verwerkt je gegevens voor ons. De database staat in Frankfurt, Duitsland (EU)."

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

## 7. Instellingen, weergave en taal

Toegevoegd op 28 december 2026 voor Story_012 tot Story_015. Waar dit hoofdstuk afwijkt van hoofdstuk 2 tot 6, geldt dit hoofdstuk. "Zwart-wit" betekent hier: Zwart op wit én Wit op zwart.

### Nieuwe en aangepaste componenten

| Component | Wat | Voor |
| --- | --- | --- |
| `primitives/Checkbox` | Krijgt een echte stijl (nu heeft het vakje geen maat) en `testID` | Story_012 |
| `primitives/Radio` | Krijgt een echte stijl (nu heeft het rondje geen maat) en `testID` | Story_014, Story_015 |
| `primitives/ErrorText` (nieuw) | `Icon` `alert-circle` met de foutmelding ernaast, wordt voorgelezen. Vervangt elke losse `Text` in `error`. Bestaat nog niet, en de regel komt op bijna elk scherm terug. `onAccent` op de limegroene kaart | Story_014 |
| `primitives/FocusRing` (nieuw) | De focusrand voor zwart-wit, op één plaats | Story_014 |
| `src/components/LanguagePicker.tsx` (nieuw) | Compacte taalkeuze met `Card` en `Radio`. Drie knoppen naast elkaar passen niet op 360 px | Story_015 |

**Stijl van `Checkbox` en `Radio`:** de hele rij is het raakvlak, minstens 56 hoog en over de volle breedte. Links het vakje (24, radius 6) of rondje (24), rand 2 in `textSecondary`, dan 12 ruimte en het label (`Text` md, mag over meer regels lopen). Aan: het vakje is gevuld met `accent` met `Icon` `checkmark` in `onAccent`, het rondje krijgt rand `accent` en een stip van 12 in `accent`.

### Story_012: akkoord bij het registreren

**Scherm:** `app/login.tsx`, alleen bij registreren.

**Layout, na het veld "Wachtwoord"**

1. `Checkbox`: "Ik ga akkoord met de privacyverklaring", standaard uit
2. Alleen bij een fout: `ErrorText`, vlak onder het vakje
3. `TextLink` "Lees onze **privacyverklaring**". Ze verhuist van onder "Account maken" naar hier
4. De bestaande algemene foutmelding (`login-error`), nu onder de link
5. "Account maken" en "Al een account?", zoals nu

De link staat op een eigen regel, los van het vakje. Zo opent een tik op het vakje nooit de verklaring, en verandert een tik op de link nooit het vinkje.

**Teksten**

| Situatie | Tekst |
| --- | --- |
| Leeg veld (gaat voor) | "Vul alle velden in." (bestaat al) |
| Geen vinkje | "Ga eerst akkoord met de privacyverklaring om een account te maken." |

**Toestanden**

- **Fout:** er is hoogstens één melding. Velden en vakje blijven staan. De melding over het vakje verdwijnt bij het aanvinken en bij een nieuwe tik op "Account maken".
- **"Account maken" blijft aan te tikken** zonder vinkje. Een uitgeschakelde knop zegt niet waarom.
- **Terug van de verklaring:** alles staat er nog, ook het vinkje. Wisselen naar inloggen maakt alles leeg.
- **Laden en offline:** zoals nu. **Leeg en geweigerd:** n.v.t., er is geen lijst en geen toestemming.

**Toegankelijkheid:** rol `checkbox` met naam en stand. Focusvolgorde: velden, vakje, melding, link, "Account maken". testID's: `consent-checkbox`, `consent-error`. `privacy-link` blijft.

**Ontwerpprincipes**

- **Helderheid en eenvoud:** vakje, melding en link staan bij elkaar.
- **Feedback:** de gebruiker leest meteen wat er nog ontbreekt.

### Story_013: privacyverklaring nagekeken

**Scherm:** `app/privacy.tsx`. De lay-out blijft. Onder de titel komt `Text` md in `textSecondary`: "Versie van 28 december 2026". testID `privacy-version`.

**Nieuwe zinnen.** Development legt ze eerst naast de code. Klopt een zin niet, dan geldt de code.

| Onderdeel | Tekst | Vanaf |
| --- | --- | --- |
| "Je akkoord" (nieuw, na "Kort") | "Bij het registreren vink je aan dat je akkoord gaat met deze verklaring. De aanmaakdatum van je account geldt als datum van je akkoord." | Deel 1 |
| "Waar je gegevens staan" | "De webversie staat bij Vercel. Supabase en Vercel kunnen technische gegevens verwerken, zoals je IP-adres." | Deel 1 |
| "Waar je gegevens staan" | "Je keuze voor de weergave staat alleen op je toestel. Ze blijft bewaard als je uitlogt." | Deel 2 |
| Dezelfde zin, aangepast | "Je keuzes voor weergave en taal staan alleen op je toestel. Ze blijven bewaard als je uitlogt." | Deel 3 |

**Toestanden en toegankelijkheid:** zoals bij Story_010. **Ontwerpprincipe:** helderheid en eenvoud, want de versie staat bovenaan.

### Story_014: Instellingen en weergave

#### A. Instellingen

**Scherm:** nieuw, `app/(app)/instellingen.tsx`. Geen tab: de tabbalk blijft staan met Profiel als actieve tab.

**Tandwiel:** rechtsboven op Profiel, boven de `Avatar`. `BackButton` met icoon `settings-outline`, label "Instellingen", 48 bij 48. Tijdens "Account verwijderen?" is het er niet.

**Layout**

1. `ScreenHeader` "Instellingen", met `chevron-back` en label "Terug"
2. `Card`: titel "Weergave" (`Text` lg display, rol `header`) en drie keer `Radio`: "Normaal", "Zwart op wit", "Wit op zwart"
3. In dezelfde kaart, `Text` sm in `textSecondary`: "De zwart-witte weergaven zijn er voor wie slecht ziet. Foto's blijven in kleur."
4. Vanaf deel 3 een `Card` met titel "Taal" en drie keer `Radio`: "Nederlands", "Français", "English"
5. `Text` sm in `textSecondary`: "Je keuze blijft bewaard op dit toestel, ook als je uitlogt." Vanaf deel 3: "Je keuzes blijven bewaard …"

De keuze gaat meteen in. Er is geen knop "Opslaan" en geen toast: het scherm zelf toont het resultaat.

**Terug:** met de pijl en met de Android-terugknop naar Profiel. Let op: zonder eigen afhandeling gaat de Android-terugknop bij tabs naar Home.

**Toestanden**

- **Laden:** de bewaarde keuze wordt gelezen tijdens het bestaande laadscherm. Zo flitst de app niet eerst in Normaal.
- **Fout:** is de keuze niet te lezen, dan Normaal, zonder melding. Lukt het bewaren niet, dan geldt de keuze tot de app sluit.
- **Offline:** werkt volledig. **Leeg en geweigerd:** n.v.t., er is altijd een keuze en geen toestemming.

**Toegankelijkheid:** elke groep heeft rol `radiogroup` met label "Weergave" of "Taal". Elke optie heeft rol `radio` en wordt als gekozen voorgelezen. Na een keuze blijft de focus staan.

testID's: `settings-button`, `settings-screen`, `settings-back`, `display-normal`, `display-black-on-white`, `display-white-on-black`, `settings-language-nl`, `settings-language-fr`, `settings-language-en`.

#### B. De drie paletten

Alle kleuren staan in `src/theme/colors.ts`. Normaal blijft gelijk.

| Kleurrol | Normaal | Zwart op wit | Wit op zwart |
| --- | --- | --- | --- |
| `background` | `#0B0B0B` | `#FFFFFF` | `#000000` |
| `surface` | `#1A1A1A` | `#FFFFFF` | `#000000` |
| `surfaceRaised` | `#262626` | `#FFFFFF` | `#000000` |
| `text` | `#F5F5F0` | `#000000` | `#FFFFFF` |
| `textSecondary` | `#9A9A9A` | `#000000` | `#FFFFFF` |
| `textMuted` | `#5E5E5E` | `#000000` | `#FFFFFF` |
| `border` | `#2E2E2E` | `#000000` | `#FFFFFF` |
| `accent` | `#DAFF3E` | `#000000` | `#FFFFFF` |
| `onAccent` | `#0B0B0B` | `#FFFFFF` | `#000000` |
| `error` | `#FF6B6B` | `#000000` | `#FFFFFF` |
| `warning` | `#FFC94D` | `#000000` | `#FFFFFF` |
| `success` | `#DAFF3E` | `#000000` | `#FFFFFF` |
| `qrDark` (nieuw) | `#000000` | `#000000` | `#000000` |
| `qrLight` (nieuw) | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |

Er zijn dus twee soorten vlakken: **leeg** (`background`, `surface`, `surfaceRaised`) met tekst in `text`, en **vol** (`accent`, `error`, `warning`, `success`, of een vlak in `text`) met tekst in `onAccent`. Zet nooit `text` op een vol vlak.

**Statusbalk:** iconen licht in Normaal en Wit op zwart, donker in Zwart op wit. De ruimte erachter blijft `background`, ook met de offline balk.

#### C. Vlakken in zwart-wit

Lege vlakken vallen weg tegen de achtergrond. Ze krijgen daarom een rand van 2 in `border`, zonder schaduw en zonder `opacity`.

| Onderdeel | In zwart-wit |
| --- | --- |
| `Card` default en raised | Rand 2 |
| `Card` highlighted | Rand 4 |
| `Card` dashed | Streepjesrand 2, zoals nu |
| `Card` accent ("Jouw week", "Code gekregen?") | Vol vlak, tekst in `onAccent` |
| `StyledButton` primary en danger | Vol vlak. Het gevaar staat in de tekst op de knop |
| `StyledButton` secondary | Leeg vlak, rand 2 |
| `StyledButton` dark | Leeg vlak (`onAccent`), tekst en rand 2 in `accent`. Valt op tegen het volle vlak van de kaart |
| Uitgeschakelde knop, keuze of `BackButton` | Leeg vlak in `background`, **streepjesrand** 2 en tekst in `text`. Geen `opacity`. Geldt voor elke variant |
| Knop die laadt | Houdt zijn vlak, met de `Spinner` in de tekstkleur. Geen streepjes |
| `InputField` | Leeg vlak, rand 2. Fout: rand 4. Ook de variant `code` op de volle kaart |
| Voorbeeldtekst in een veld | Zou zonder grijs op ingevulde tekst lijken. Ze staat daarom als `Text` sm **boven** het veld en het veld blijft leeg. Op de volle kaart in `onAccent`. De bolletjes bij Wachtwoord vallen weg |
| `Badge` | Vol vlak met `onAccent`. Ook `error`, dat nu `text` gebruikt |
| `Tag` | Rand 2 |
| `Skeleton` | Leeg vlak met rand 1, stilstaand (nu verandert de doorzichtigheid) |
| `Avatar` zonder foto | Rand 2, initialen in `text`. Met `ring`: rand 4 |
| "+3" in `AvatarStack` | Vol vlak, zoals nu |
| Icoonvakken (`ChoiceCard`, `RatingCard`, `GroupCard`), `PhotoBox` zonder foto, `GroupBanner`, `LoginHero`, `BackButton` | Rand 2 |
| "@ Je stamcafé" op `LoginHero` | Rand 2 |
| Score op een foto (`StarDisplay` pill) | Vol vlak met rand 2 in `onAccent`, zodat het op elke foto opvalt |
| `Toast` | Vol vlak met rand 2 in `onAccent`, zodat het loskomt van knoppen eronder |
| Tabbalk | `background` met bovenrand 2. De ronde knop is een vol vlak met icoon in `onAccent` |
| `SegmentedControl` | Rand 2, het actieve deel is een vol vlak |
| `Divider` | 1, in `border` |
| Emoji in teksten van de app (🍻, 🍺, ⚠) | Weg in zwart-wit, want ze zijn gekleurd. ⚠ wordt in elke weergave het icoon van `ErrorText`. Emoji van gebruikers blijven |

**Foto's** blijven in kleur, zonder filter. **QR-code:** in elke weergave `qrDark` op `qrLight`, met de bestaande witte rand van 48. Sinds 29 december 2026 is die rand 40 (hoofdstuk 12).

> **Vervangen op 29 december 2026:** `LoginHero`, met "@ Je stamcafé", is weg van de inlogpagina. `AvatarStack`, met "+3", is weg van het groepsscherm. Hun regels hierboven, en `LoginHero` in deel E, gelden niet meer. Zie hoofdstuk 12.

**Focus:** `FocusRing` ligt binnen de rand van elk klikbaar element en veld: 3 `text`, 2 `background`, 3 `text`. Die dubbele lijn is zichtbaar op een leeg én op een vol vlak, en `Card` knipt ze niet af. Zet in zwart-wit de standaard focuslijn van de browser uit. In Normaal blijft de focus zoals nu.

#### D. Nooit alleen kleur

Geldt in elke weergave, tenzij er iets anders staat.

| Wat | Herkenbaar aan |
| --- | --- |
| Fout | `alert-circle` en tekst. Een veld heeft in zwart-wit ook rand 4 |
| Toast | Tekst, met `checkmark-circle` (gelukt), `alert-circle` (fout) of geen icoon (default) |
| Gekozen `Radio` of `Checkbox` | Stip of vinkje |
| Gekozen `ChoiceChip` | Vinkje, nu ook bij `accent` (filter op Home) |
| Gekozen `ChoiceCard` | `checkmark-circle` vóór "Wijzig". De schermlezer hoort "gekozen" |
| Actief deel van `SegmentedControl` | Vinkje vóór de tekst |
| Actieve tab | Gevuld icoon. In zwart-wit ook een streep van 4 bovenaan de tab, en onder de ronde knop |
| Score lezen | Ster met cijfer, bijvoorbeeld "4,5" |
| Score geven | Het cijfer in elk vak, en "4/5 · Heel goed" erboven |
| Offline | Icoon en tekst in de balk |
| Uitgeschakeld | De schermlezer zegt "uitgeschakeld". In zwart-wit ook de streepjesrand |
| Link | Onderstreept |

#### E. Grote letters

- **`height` wordt `minHeight`:** de vakken van `StarRating` (60) en `LoginHero` (220). Knoppen, velden, chips en rijen hebben al `minHeight`. Geef ze ook 8 ruimte boven en onder, zodat tekst de rand niet raakt.
- **Vast mag blijven** als er geen tekst in staat: `GroupBanner`, icoonvakken, foto's, QR-code en de ronde knop.
- **Meer regels:** haal `numberOfLines` weg bij namen van bieren, cafés, groepen en gebruikers, details, reviews en de begroeting. Ook tekst op knoppen loopt door, gecentreerd.
- **`ScreenHeader`:** de titel staat nu los over de rij. Zet hem naast de knop in de rij, zodat hij kan doorlopen.
- **Vanaf 1,3 keer de gewone letter:** wat naast elkaar staat, komt onder elkaar. Dat geldt voor `SegmentedControl`, de cijfers van "Jouw week", het codeveld met "Join", en naam en score in `FeedCard` en `RatingCard`. Vrienden bij "Nu actief" krijgen 112 breedte in plaats van 72.
- **Grote titels:** xl groeit tot 1,6 keer en xxl tot 1,3 keer. Zo breekt een woord niet middenin, en een titel blijft groter dan gewone tekst.
- **Initialen en "+3"** groeien niet mee. De naam of het aantal staat ernaast en wordt voorgelezen.
- **Tabbalk:** labels groeien tot 1,2 keer, want vijf woorden passen niet naast elkaar op 360 px. Vanaf 1,3 worden de iconen 32 in plaats van 26. De balk groeit mee in hoogte.

**Ontwerpprincipes**

- **Toegankelijkheid:** 21 op 1 contrast, een dikke focus en tekst die meegroeit.
- **Personalisatie:** de gebruiker kiest wat hij goed kan lezen.
- **Feedback:** de hele app verandert meteen bij de tik.
- **Consistentie:** twee soorten vlakken en één rand, op elk scherm.

### Story_015: taal

#### Taalkeuze op login en registreren

**Scherm:** `app/login.tsx`, rechts in de bovenste rij.

- **Inloggen:** links `Badge` "BIERAPP" en "18+", rechts de taalknop.
- **Registreren:** links de terugknop, rechts de taalknop.
- Past het niet naast elkaar, dan loopt de rij door op een tweede regel.

**`LanguagePicker`**

- **Dicht:** een ronde knop, 48 hoog, rand 1 in `textSecondary` (zwart-wit: 2): `Icon` `globe-outline`, de huidige taal in haar eigen naam, `chevron-down`.
- **Open:** onder de rij komt een `Card` met drie keer `Radio`: "Nederlands", "Français", "English". Ze duwt de inhoud omlaag en bedekt niets.
- **Kiezen:** de tekst verandert meteen en de kaart sluit. Nog een tik op de knop sluit ook. Wat ingevuld is, ook het vinkje, blijft staan. Een zichtbare foutmelding verandert mee van taal.

**Toestanden:** werkt offline. Is de bewaarde taal niet te lezen, dan geldt de taal van het toestel. **Leeg, laden en geweigerd:** n.v.t., de talen zitten in de app.

**Toegankelijkheid:** label "Taal kiezen, nu Nederlands", in de huidige taal, met de stand open of dicht. testID's: `language-button`, `language-option-nl`, `language-option-fr`, `language-option-en`.

#### Teksten van de nieuwe onderdelen

De gebruiker wordt overal met "tu" en "you" aangesproken. De talen staan altijd in hun eigen naam.

| Nederlands | Frans | Engels |
| --- | --- | --- |
| Ik ga akkoord met de privacyverklaring | J'accepte la déclaration de confidentialité | I agree to the privacy statement |
| Ga eerst akkoord met de privacyverklaring om een account te maken. | Accepte d'abord la déclaration de confidentialité pour créer un compte. | Agree to the privacy statement first to create an account. |
| Versie van 28 december 2026 | Version du 28 décembre 2026 | Version of 28 December 2026 |
| Instellingen | Paramètres | Settings |
| Weergave | Affichage | Display |
| Normaal / Zwart op wit / Wit op zwart | Normal / Noir sur blanc / Blanc sur noir | Normal / Black on white / White on black |
| De zwart-witte weergaven zijn er voor wie slecht ziet. Foto's blijven in kleur. | Les affichages en noir et blanc aident les personnes malvoyantes. Les photos restent en couleur. | The black and white displays are for people with low vision. Photos stay in colour. |
| Taal | Langue | Language |
| Je keuzes blijven bewaard op dit toestel, ook als je uitlogt. | Tes choix restent enregistrés sur cet appareil, même si tu te déconnectes. | Your choices stay saved on this device, even if you log out. |
| Taal kiezen, nu Nederlands | Choisir la langue, actuellement français | Choose language, currently English |
| Tabs: Home, Ratings, Bier raten, Groepen, Profiel | Accueil, Notes, Noter une bière, Groupes, Profil | Home, Ratings, Rate a beer, Groups, Profile |

#### Bevestigingswoord om het account te wissen

| Taal | Woord | Label van het veld |
| --- | --- | --- |
| Nederlands | VERWIJDER | "Typ VERWIJDER om te bevestigen" |
| Frans | SUPPRIMER | "Tape SUPPRIMER pour confirmer" |
| Engels | DELETE | "Type DELETE to confirm" |

Alleen het woord van de huidige taal werkt, in hoofdletters. Het veld, de controle en de privacytekst gebruiken dezelfde vertaalsleutel, zodat ze niet uit elkaar kunnen lopen.

**Langere tekst:** Frans is vaak langer. De regels voor grote letters vangen dat op.

**Ontwerpprincipes**

- **Intuïtieve acties:** wie de huidige taal niet begrijpt, herkent de wereldbol en zijn eigen taal.
- **Progressive disclosure:** de drie talen verschijnen pas na een tik, zodat inloggen centraal blijft.
- **Personalisatie:** de app volgt eerst het toestel en daarna de keuze van de gebruiker.

---

## 8. Profielfoto en groepsbanner

Toegevoegd op 28 december 2026 voor Story_016 en Story_017, volgens ADR006. Waar dit hoofdstuk afwijkt van hoofdstuk 2 tot 7, geldt dit hoofdstuk.

### Nieuwe en aangepaste componenten

| Component | Wat | Voor |
| --- | --- | --- |
| `src/components/PhotoManager.tsx` (nieuw) | De knop en de kaart om één bewaarde foto te beheren. `PhotoField` past niet: dat staat altijd open, toont een voorbeeld en hoort bij een formulier dat je later post. Toont alleen wat het krijgt: het scherm roept de service op | Story_016, Story_017 |
| `primitives/Avatar` | Eén letter in plaats van twee, `onError` via `usePhotoFallback`, en een optioneel `accessibilityLabel` en `testID` | Story_016 |
| `AvatarStack` | Krijgt per lid een naam en een optionele foto, in plaats van alleen namen | Story_016 |
| `MemberRow`, `FeedCard` | Geven de foto door aan `Avatar`. `HomeHeader` en `ActiveFriends` doen dat al | Story_016 |
| `GroupBanner`, `GroupCard` | Optionele foto in het bestaande vlak, met het icoon als er geen foto is of ze niet laadt | Story_017 |
| `MenuRow` | Optioneel `disabled`, zoals bij `StyledButton` | Story_016 |

`PhotoField` op Toevoegen verandert niet.

> **Vervangen op 29 december 2026:** `AvatarStack` bestaat niet meer, en de gesloten knop zit niet meer in `PhotoManager`. Bij de banner is die knop nu een potlood. Zie Story_028 in hoofdstuk 12.

### Een foto beheren (`PhotoManager`)

Gelijk voor de profielfoto en de banner. Alleen de teksten en het voorvoegsel van de testID's verschillen.

**Dicht:** `StyledButton` secondary "Foto toevoegen", of "Foto wijzigen" als er een foto bewaard is.

**Open:** de knop maakt plaats voor een `Card highlighted`, zoals bij "Gebruikersnaam wijzigen":

1. `Text` lg display, rol `header`: de titel
2. `Text` sm, `textSecondary`: wie de foto ziet en dat ze meteen bewaard wordt
3. `StyledButton` secondary: "Maak foto" (niet op web)
4. `StyledButton` secondary: "Kies uit galerij"
5. `StyledButton` secondary: "Verwijder foto", alleen als er een foto bewaard is
6. Alleen als het nodig is: de kaart "camera geweigerd" of `ErrorText`
7. `StyledButton` secondary: "Annuleren"

Er is geen limegroene knop: maken en kiezen zijn evenwaardig, en er valt niets op te slaan.

**Toestanden**

| Toestand | Gedrag |
| --- | --- |
| Gekozen | Bewaart meteen, zonder voorbeeld of vraag. De oude foto blijft in beeld tot de nieuwe bewaard is |
| Bezig met bewaren of verwijderen | De aangetikte knop toont de `Spinner`, alle andere knoppen in de kaart zijn uit. Eronder staat de tekst "bezig", die voorgelezen wordt. Een tweede tik doet niets |
| Galerij of camera staat open | Nog niet "bezig". Zo blijven de knoppen niet hangen in een browser die annuleren niet meldt |
| Geannuleerd in galerij of camera | Er verandert niets, de kaart blijft open, geen melding |
| Gelukt | De kaart sluit, de foto verandert en er komt een `Toast` |
| Bewaren of verwijderen mislukt | `ErrorText` in de kaart. De kaart blijft open en de oude foto blijft staan |
| Foto niet te openen | De bestaande melding `errors.photoOpen` |
| Camera geweigerd | `Card` met uitleg, zoals in hoofdstuk 3. Kan de app niet meer vragen, dan ook "Open instellingen" |
| Offline | Kiezen kan, bewaren geeft de fout |
| Foto bewaard, maar laadt niet | De letter of het icoon staat er. De knop blijft "Foto wijzigen", met "Verwijder foto". Kijk dus naar het pad, niet naar de link |

- Een nieuwe tik op een knop wist de vorige fout of weigering. "Annuleren" en opnieuw openen doen dat ook.
- Verwijderen vraagt geen bevestiging: er zijn al twee tikken nodig, en een foto is snel opnieuw gekozen.

**Toegankelijkheid**

- Bij het openen gaat de schermlezer naar de titel (`focusOnMount`). Focusvolgorde: zoals de lijst hierboven.
- Knoppen zijn minstens 52 hoog en staan altijd onder elkaar, ook bij grote letters.

### Story_016: profielfoto

**Scherm:** `app/(app)/profiel.tsx`.

**Layout:** `Avatar` xl met ring, dan de gesloten knop, dan naam, e-mail en "Wijzig". De fotoknop staat bij de foto en "Wijzig" bij de naam, zodat duidelijk is wat elke knop doet. De open kaart staat op dezelfde plaats als "Gebruikersnaam wijzigen", onder dit blok.

- Er is hoogstens één kaart open. Zolang één kaart open is, zijn de fotoknop en "Wijzig" weg.
- Terwijl een foto bewaard of verwijderd wordt, zijn ook "Uitloggen" en "Account verwijderen" uit. Anders kan een foto achterblijven na het verwijderen van het account. De tabbalk en het tandwiel blijven werken.

**De foto tonen**

| Plaats | `Avatar` |
| --- | --- |
| Profiel | xl, ring |
| Home, begroeting | lg, ring |
| Home, "Nu actief" | lg, ring |
| Home, `FeedCard` met en zonder bierfoto | md |
| Groepsdetail, `AvatarStack` | md. "+3" blijft |
| Groepsdetail, `MemberRow` | md, ring bij jezelf |

- **Altijd rond**, gevuld (`cover`), het midden van de foto. Geen bijsnijden.
- **Zonder foto, of als ze niet laadt:** de eerste letter van de naam, als hoofdletter. Spaties vooraan tellen niet mee. Zonder naam: "?". Geen foutmelding.
- **Tijdens het laden van de link:** de letter.
- **Zwart-wit:** de foto blijft in kleur, zonder filter. De ring wordt 4, zoals nu. De letter krijgt rand 2.
- **Grote letters:** de letter groeit niet mee, want de naam staat ernaast (hoofdstuk 7E).

**Toegankelijkheid:** alleen op Profiel heeft de foto een label en rol `image`. Overal elders staat de naam ernaast en is de `Avatar`, met foto of letter, verborgen voor de schermlezer.

testID's: `profile-photo-edit` (gesloten knop), `profile-photo-camera`, `profile-photo-gallery`, `profile-photo-remove`, `profile-photo-cancel`, `profile-photo-busy`, `profile-photo-denied`, `profile-photo-settings`, `profile-photo-error`. De `Toast` blijft `profile-toast`. `Avatar` zet achter zijn testID `-image` of `-letter`: `profile-photo-image`, `profile-photo-letter`. In de lijsten is dat testID `member-<id>-avatar` en `<testID van de kaart>-avatar`.

**Ontwerpprincipes**

- **Progressive disclosure:** de fotoknoppen verschijnen pas na een tik, zodat Profiel rustig blijft.
- **Feedback:** spinner, toast en de nieuwe foto tonen dat het gelukt is.
- **Personalisatie:** vrienden herkennen je aan je eigen foto.
- **Consistentie:** dezelfde kaart als bij de gebruikersnaam, en overal dezelfde ronde foto.

### Story_017: groepsbanner

**Scherm:** `app/(app)/groepen/[id].tsx` en `app/(app)/groepen/index.tsx`.

**Groepsdetail, van boven naar onder**

1. `GroupBanner`: 170 hoog, radius 28, foto vullend (`cover`), met de terugknop linksboven
2. Alleen voor de maker, zodra de groep geladen is: `PhotoManager`, vlak onder de banner
3. Naam, aantal leden, `AvatarStack` en de rest, zoals nu

Een gewoon lid ziet geen knop en ook geen uitleg daarover.

> **Vervangen op 29 december 2026:** de gesloten knop is een potlood op de banner, `AvatarStack` is weg en de leden staan in een pop-up. Zie Story_028 in hoofdstuk 12.

**Groepenlijst:** het vakje van 76 in `GroupCard` toont dezelfde foto, met radius 20. Er zijn daar geen knoppen.

**Zonder banner, tijdens het laden, of als hij niet laadt:** het bestaande icoon, zonder foutmelding.

**Terugknop op de banner:** altijd leesbaar, want `BackButton` heeft een eigen ondoorzichtig vlak: icoon in `text` op `surface`. Laat dat vlak dekkend en leg geen verloop of filter over de foto.

| Weergave | Terugknop op de foto |
| --- | --- |
| Normaal | Licht icoon op een donker rondje |
| Zwart op wit | Zwart icoon op een wit rondje met zwarte rand 2 |
| Wit op zwart | Wit icoon op een zwart rondje met witte rand 2 |

**Zwart-wit:** de foto blijft in kleur. De banner en het vakje houden hun rand 2, ook met foto, zodat een lichte of donkere foto niet wegvalt.

**Geweigerd door de database** (de gebruiker is geen maker meer): `ErrorText` met `errors.bannerDenied`. Andere fouten geven `errors.bannerSave` of `errors.bannerRemove`.

**Terug tijdens het bewaren:** mag. De foto wordt verder bewaard en staat er bij het volgende laden. Er komt dan geen toast.

**Toegankelijkheid:** de foto op het groepsdetail heeft rol `image` en label "Banner van [groep]". Het icoon en het vakje in de lijst zijn verborgen voor de schermlezer, want de kaart leest de groepsnaam al voor. Focusvolgorde: terugknop, banner, knop, naam.

testID's: `group-banner-edit`, `group-banner-camera`, `group-banner-gallery`, `group-banner-remove`, `group-banner-cancel`, `group-banner-busy`, `group-banner-denied`, `group-banner-settings`, `group-banner-error`, `group-banner-image`, `group-banner-icon` (zonder foto) en in de lijst `group-banner-thumb-<groep-id>` (alleen met foto). `group-back` en `group-toast` blijven.

**Ontwerpprincipes**

- **Helderheid en eenvoud:** wie niets kan wijzigen, ziet geen knoppen.
- **Consistentie:** beheren werkt net als bij de profielfoto, en lijst en detail tonen dezelfde foto.
- **Toegankelijkheid:** de terugknop hangt niet af van de kleuren in de foto.

### Teksten in drie talen

Bestaande sleutels die `PhotoManager` hergebruikt: `photo.take`, `photo.pick`, `photo.remove` (profielfoto), `photo.openSettings`, `common.cancel`, `errors.photoOpen` en `errors.settingsOpen`. Niet hergebruiken: `photo.cameraDenied` en `errors.photoUpload`, want die gaan over een rating.

| Sleutel | Nederlands | Frans | Engels |
| --- | --- | --- | --- |
| `photo.saving` | Bezig met bewaren… | Enregistrement en cours… | Saving… |
| `photo.removing` | Bezig met verwijderen… | Suppression en cours… | Removing… |
| `photo.cameraDeniedShort` | Geen toegang tot je camera. Kies een foto uit je galerij. | Pas d'accès à ton appareil photo. Choisis une photo dans ta galerie. | No access to your camera. Choose a photo from your gallery. |
| `profile.photoLabel` | Je profielfoto | Ta photo de profil | Your profile photo |
| `profile.photoNone` | Je hebt nog geen profielfoto | Tu n'as pas encore de photo de profil | You don't have a profile photo yet |
| `profile.photoAdd` | Foto toevoegen | Ajouter une photo | Add photo |
| `profile.photoChange` | Foto wijzigen | Modifier la photo | Change photo |
| `profile.photoTitle` | Profielfoto | Photo de profil | Profile photo |
| `profile.photoHint` | Je foto wordt meteen bewaard. Je groepsgenoten zien ze. | Ta photo est enregistrée immédiatement. Les membres de tes groupes la voient. | Your photo is saved right away. The members of your groups can see it. |
| `profile.photoSaved` | Je profielfoto is bewaard. | Ta photo de profil est enregistrée. | Your profile photo has been saved. |
| `profile.photoRemoved` | Je profielfoto is verwijderd. | Ta photo de profil est supprimée. | Your profile photo has been removed. |
| `group.bannerLabel` | Banner van {{group}} | Bannière de {{group}} | Banner of {{group}} |
| `group.bannerAdd` | Banner toevoegen | Ajouter une bannière | Add banner |
| `group.bannerChange` | Banner wijzigen | Modifier la bannière | Change banner |
| `group.bannerTitle` | Banner van je groep | Bannière de ton groupe | Your group's banner |
| `group.bannerHint` | Je banner wordt meteen bewaard. Alleen de leden van deze groep zien hem. | Ta bannière est enregistrée immédiatement. Seuls les membres de ce groupe la voient. | Your banner is saved right away. Only the members of this group can see it. |
| `group.bannerRemove` | Verwijder banner | Supprimer la bannière | Remove banner |
| `group.bannerSaved` | De banner is bewaard. | La bannière est enregistrée. | The banner has been saved. |
| `group.bannerRemoved` | De banner is verwijderd. | La bannière est supprimée. | The banner has been removed. |
| `errors.profilePhotoSave` | Je profielfoto kon niet bewaard worden. Controleer je internet en probeer opnieuw. | Ta photo de profil n'a pas pu être enregistrée. Vérifie ta connexion internet et réessaie. | Your profile photo could not be saved. Check your internet and try again. |
| `errors.profilePhotoRemove` | Je profielfoto kon niet verwijderd worden. Controleer je internet en probeer opnieuw. | Ta photo de profil n'a pas pu être supprimée. Vérifie ta connexion internet et réessaie. | Your profile photo could not be removed. Check your internet and try again. |
| `errors.bannerSave` | De banner kon niet bewaard worden. Controleer je internet en probeer opnieuw. | La bannière n'a pas pu être enregistrée. Vérifie ta connexion internet et réessaie. | The banner could not be saved. Check your internet and try again. |
| `errors.bannerRemove` | De banner kon niet verwijderd worden. Controleer je internet en probeer opnieuw. | La bannière n'a pas pu être supprimée. Vérifie ta connexion internet et réessaie. | The banner could not be removed. Check your internet and try again. |
| `errors.bannerDenied` | De banner is niet gewijzigd. Alleen de maker van de groep kan dat. | La bannière n'a pas été modifiée. Seul le créateur du groupe peut le faire. | The banner was not changed. Only the creator of the group can do that. |

Label van de `Avatar` op Profiel: `profile.photoLabel` als er een foto bewaard is, ook als ze niet laadt. Anders `profile.photoNone`.

**Aangepast bij "Account verwijderen?"**

| Sleutel | Nederlands | Frans | Engels |
| --- | --- | --- | --- |
| `delete.goesAccount` | Je account, e-mailadres, gebruikersnaam en profielfoto | Ton compte, ton adresse e-mail, ton nom d'utilisateur et ta photo de profil | Your account, email address, username and profile photo |
| `delete.staysGroups` | Groepen met andere leden. Was jij de maker, dan wordt het lid dat er het langst in zit de nieuwe maker en verdwijnt de banner. | Les groupes avec d'autres membres. Si tu en étais le créateur, le membre qui en fait partie depuis le plus longtemps devient le nouveau créateur et la bannière disparaît. | Groups with other members. If you were the creator, the member who has been in the group longest becomes the new creator and the banner disappears. |

### Privacytekst

**Scherm:** `app/privacy.tsx`. De lay-out blijft. De versiedatum is de dag waarop deze tekst verandert: 28 december 2026. Development legt elke zin naast de code. Klopt een zin niet, dan geldt de code.

Nieuw: `privacy.data.profilePhoto` en `privacy.data.banner` na `privacy.data.photos`, en `privacy.who.profilePhoto` en `privacy.who.banner` na `privacy.who.username`. De andere sleutels bestaan al en krijgen deze volledige tekst.

| Sleutel | Nederlands | Frans | Engels |
| --- | --- | --- | --- |
| `privacy.data.photos` | De foto's bij je ratings, als je die toevoegt. Verborgen locatiegegevens in een fotobestand bewaren we niet. Dat geldt ook voor je profielfoto en een banner. | Les photos de tes notes, si tu en ajoutes. Nous ne conservons pas les données de position cachées dans un fichier photo. C'est aussi le cas pour ta photo de profil et une bannière. | The photos with your ratings, if you add them. We do not store hidden location data in a photo file. The same goes for your profile photo and a banner. |
| `privacy.data.profilePhoto` | Je profielfoto, als je die toevoegt. | Ta photo de profil, si tu en ajoutes une. | Your profile photo, if you add one. |
| `privacy.data.banner` | De banner van een groep die je maakte, als je die toevoegt. | La bannière d'un groupe que tu as créé, si tu en ajoutes une. | The banner of a group you created, if you add one. |
| `privacy.data.location` | Je locatie, als je die bij de foto van een rating deelt: de coördinaten en soms een plaatsnaam. Met je toestemming halen we ze per foto één keer op, nooit op de achtergrond. | Ta position, si tu la partages avec la photo d'une note : les coordonnées GPS et parfois un nom de lieu. Avec ton autorisation, nous la demandons une seule fois par photo, jamais en arrière-plan. | Your location, if you share it with the photo of a rating: the coordinates and sometimes a place name. With your permission we get it once per photo, never in the background. |
| `privacy.who.profilePhoto` | Je profielfoto zien de leden van je groepen, ook wie later lid wordt. Andere gebruikers zien ze niet. | Les membres de tes groupes voient ta photo de profil, y compris ceux qui les rejoignent plus tard. Les autres utilisateurs ne la voient pas. | The members of your groups see your profile photo, including anyone who joins later. Other users do not see it. |
| `privacy.who.banner` | De banner van een groep zien alleen de leden van die groep, ook wie later lid wordt. Alleen de maker kan hem toevoegen, vervangen of verwijderen. | Seuls les membres d'un groupe voient sa bannière, y compris ceux qui le rejoignent plus tard. Seul le créateur peut l'ajouter, la remplacer ou la supprimer. | Only the members of a group see its banner, including anyone who joins later. Only the creator can add, replace or remove it. |
| `privacy.location.text` | Gaf je de app al toegang tot je locatie, dan haalt ze die vanzelf op als je een foto bij een rating kiest. Je ziet dat onder de foto en kan de locatie weghalen vóór je post. Bij een profielfoto of banner halen we geen locatie op. | Si tu as déjà donné à l'app l'accès à ta position, elle la demande automatiquement quand tu choisis une photo pour une note. Tu le vois sous la photo et tu peux supprimer la position avant de publier. Pour une photo de profil ou une bannière, nous ne demandons pas de position. | If you already gave the app access to your location, it gets your location automatically when you choose a photo for a rating. You see this below the photo and can remove the location before you post. For a profile photo or banner, we do not get a location. |
| `privacy.howLong.text` | Tot je je account verwijdert. Wat dan blijft bestaan, lees je onder "$t(privacy.deleteAll.title)". Een locatie kan je weghalen vóór je de rating post. Daarna verdwijnt ze alleen als je je account verwijdert. Dat geldt ook voor je ratings en de foto's erbij. Je profielfoto en de banner van een groep die je maakte, kan je altijd vervangen of verwijderen. De app verwijdert dan het oude bestand. Mislukt dat, of mislukt het bewaren van een nieuwe foto, dan kan er een los bestand achterblijven. Dat blijft bewaard tot je je account verwijdert, en alleen jij kan het openen. | Jusqu'à ce que tu supprimes ton compte. Ce qui reste ensuite est expliqué sous « $t(privacy.deleteAll.title) ». Tu peux supprimer une position avant de publier la note. Ensuite, elle ne disparaît que si tu supprimes ton compte. C'est aussi le cas pour tes notes et leurs photos. Tu peux toujours remplacer ou supprimer ta photo de profil et la bannière d'un groupe que tu as créé. L'app supprime alors l'ancien fichier. Si cela échoue, ou si l'enregistrement d'une nouvelle photo échoue, un fichier isolé peut rester. Il est conservé jusqu'à ce que tu supprimes ton compte, et toi seul peux l'ouvrir. | Until you delete your account. You can read what remains after that under "$t(privacy.deleteAll.title)". You can remove a location before you post the rating. After that it only disappears if you delete your account. The same goes for your ratings and their photos. You can always replace or remove your profile photo and the banner of a group you created. The app then deletes the old file. If that fails, or if saving a new photo fails, a leftover file may remain. It is kept until you delete your account, and only you can open it. |
| `privacy.deleteAll.how` | Ga naar Profiel, tik op "$t(profile.deleteAccount)" en typ $t(delete.word). Je account, profielfoto, ratings, foto's, banners en locaties verdwijnen dan. Groepen waar je alleen in zit, verdwijnen ook. | Va dans Profil, appuie sur « $t(profile.deleteAccount) » et tape $t(delete.word). Ton compte, ta photo de profil, tes notes, tes photos, tes bannières et tes positions disparaissent alors. Les groupes dont tu es le seul membre disparaissent aussi. | Go to Profile, tap "$t(profile.deleteAccount)" and type $t(delete.word). Your account, profile photo, ratings, photos, banners and locations then disappear. Groups where you are the only member disappear too. |
| `privacy.deleteAll.stays` | Groepen met andere leden blijven bestaan. Was jij de maker, dan wordt het lid dat er het langst in zit de nieuwe maker en heeft de groep geen banner meer. Bieren en cafés die je toevoegde, blijven ook bestaan, zonder je naam. | Les groupes avec d'autres membres continuent d'exister. Si tu en étais le créateur, le membre qui en fait partie depuis le plus longtemps devient le nouveau créateur et le groupe n'a plus de bannière. Les bières et les cafés que tu as ajoutés restent aussi, sans ton nom. | Groups with other members remain. If you were the creator, the member who has been in the group longest becomes the new creator and the group no longer has a banner. Beers and bars you added also remain, without your name. |

---

## 9. Feedback van testers

Toegevoegd op 28 december 2026 voor Story_018 tot Story_027. Waar dit hoofdstuk afwijkt van hoofdstuk 2 tot 8, geldt dit hoofdstuk.

### Nieuwe en aangepaste componenten

| Component | Wat | Voor |
| --- | --- | --- |
| `src/components/ExpandableText.tsx` (nieuw) | Review van 3 regels met een knop. Bestaat nog niet en komt terug in elke kaart | Story_018 |
| `src/components/RatingFeed.tsx` (nieuw) | Lijst van `FeedCard` met lege staat, "Meer laden" en fout. Zo werken Home, groep, café en topbier gelijk | Story_021, 022, 024 |
| `src/components/TopBeerRow.tsx` (nieuw) | De schuifbare rij `TopBeerCard` met pijl. `Row scroll` weet niet of er nog meer is | Story_020 |
| `src/components/LikeButton.tsx` (nieuw) | Hartje en aantal: twee knoppen naast elkaar | Story_025 |
| `FeedCard`, `RatingCard` | Een vlak dat het detailscherm opent, `ExpandableText`, en bij `FeedCard` ook `LikeButton` | Story_018, 023, 025 |
| `TopBeerCard` | `onPress` met label, en een breedte die `TopBeerRow` bepaalt | Story_020, 024 |

### Geldt voor deze stories

**Geen knop in een knop.** De kaart zelf is geen knop. In een `FocusPressable` (testID `<kaart>-open`) zitten foto, auteur, bier, details en score. Daaronder staan los: review, locatie en likes. Een knop in een knop is op web ongeldig en onbereikbaar voor TalkBack. Een tik op de reviewtekst opent ook het detailscherm, maar die tekst is geen extra stop voor de schermlezer of de Tab-toets.

**Nieuwe schermen:** `Screen padding="lg"`, `Stack gap="lg"` en bovenaan `ScreenHeader` met `chevron-back` en `common.back`. De tabbalk blijft staan. Tab Home blijft actief, behalve bij Uitleg (geen tabbalk).

**Terug:** pijl en Android-knop gaan naar het vorige scherm. Is er geen vorig scherm, dan naar Home. Bij tabs vraagt dat `backBehavior="history"`. De bestaande terugknoppen van groep, Instellingen en scanner blijven zoals ze zijn.

**Ander id op hetzelfde scherm:** eerst leegmaken en laden, en bovenaan beginnen. Een laat antwoord van het vorige id telt niet.

| Staat | Café, topbier en detail | Feed op Home en groep |
| --- | --- | --- |
| Laden | `CardSkeleton` | `CardSkeleton`, de rest van het scherm staat er al |
| Leeg | `EmptyState` | `EmptyState` |
| Niet gevonden | `EmptyState` met knop "Naar Home" | n.v.t. |
| Fout of offline | `EmptyState` met de fout en `common.retry`. Offline ook de bestaande balk | `ErrorText` met `common.retry` op de plaats van de lijst |
| Opnieuw laden mislukt | Wat er stond, blijft staan | Wat er stond, blijft staan |

### Story_018: commentaar inklappen

`Text` met hoogstens 3 regels en daaronder een tekstknop van 48 hoog, links uitgelijnd, `accent`, met `chevron-down` of `chevron-up`.

- **Meten:** `onTextLayout` werkt niet op web. Vergelijk de hoogte van de volledige tekst (onzichtbaar, verborgen voor de schermlezer) met die van 3 regels. Meet opnieuw als breedte of lettergrootte verandert.
- **Toegankelijkheid:** rol `button`, met `accessibilityState.expanded`.
- testID's: `<kaart>-review` (blijft) en `<kaart>-review-toggle`.

### Story_019: na het opslaan naar Home

**Scherm:** `toevoegen.tsx` en `index.tsx`. De `Toast` (`rating-toast`) verhuist naar Home, met dezelfde teksten, varianten en 3 seconden. Hij wordt één keer doorgegeven via een store in het geheugen, niet via de URL: anders komt hij terug na herladen. Fouten op het formulier blijven waar ze staan.

### Story_020: toppers van de week

> **Vervangen op 29 december 2026:** de pijl is weg, met "Tik", "Weg", `home-tops-next` en de tekst `home.topNext`. De breedte van de kaarten blijft. Zie Story_029 in hoofdstuk 12.

- **Pijl:** `BackButton` met `chevron-forward`, 48 groot, rechts over de rand van de rij, halverwege de foto. Het dekkende vlak houdt ze leesbaar op elke foto.
- **Breedte:** passen alle kaarten op hun gewone breedte (172, bij grote letters 240), dan verandert er niets. Anders worden de kaarten zo breed dat er een aantal volledig past, minstens één, plus 40% van de volgende. Bij grote letters 20%.
- **Tik:** schuift door met het aantal volledig zichtbare kaarten.
- **Weg:** aan het einde, met een marge van enkele pixels.
- testID's: `home-tops-row`, `home-tops-next`. `top-beer-<rang>` blijft.

### Story_021: café

**Scherm:** nieuw, `app/(app)/cafe/[id].tsx`. Bereikbaar via `home-hotspot`. De tekst op de kaart zelf blijft.

1. `ScreenHeader` "Café" (`cafe-back`)
2. `Card raised`: naam (`Text` xl, rol `header`, `cafe-name`), stad (`cafe-city`), dan `StarDisplay` met het gemiddelde (`cafe-score`) en het aantal (`cafe-count`)
3. `HomeSection` "Ratings in je groepen" met `RatingFeed` (`cafe-feed`, kaarten `feed-card`)

Zonder ratings vallen score en aantal weg en volgt de lege staat. Niet gevonden: `cafe-missing`. Fout: `cafe-retry`.

### Story_022: feeds

> **Vervangen op 29 december 2026:** de chips op Home kiezen een periode in plaats van een groep (Story_029). Op het groepsdetail staan geen leden meer boven de feed (Story_028). Zie hoofdstuk 12.

- **Home:** de chips blijven. Een andere chip toont eerst `CardSkeleton` en dan die feed. Vernieuwen door te trekken begint weer bij de eerste 20.
- **Groepsdetail:** onder de leden komt `HomeSection` "Ratings in deze groep" (`group-feed`). Onderaan, want de feed wordt lang en leden en code moeten vindbaar blijven. Mislukt alleen de feed, dan blijft de rest van de groep staan.
- **Mijn ratings:** alles wordt geladen, want zoeken en rang gaan over alles. Er worden er 20 getoond. Zoeken of sorteren begint weer bij 20.
- **"Meer laden":** `StyledButton` secondary onder de lijst, met `Spinner` tijdens het laden. Fout: `ErrorText` erboven, de knop blijft.
- **Terug van een detail:** de app ververst zoveel ratings als er al stonden, zonder skelet.
- testID's: `feed-more`, `feed-more-error`, `feed-retry`, `ratings-more`.

### Story_023: rating in detail

**Scherm:** `app/(app)/details/[id].tsx`, nu een doorverwijzing naar Home.

1. `ScreenHeader` "Rating" (`detail-back`)
2. `PhotoBox` over de volle breedte, 4 op 3 (`detail-photo`). Zonder foto, of als ze niet laadt: weg
3. Biernaam (`Text` xl, rol `header`, `detail-beer-name`), brouwerij en stijl, `StarDisplay` (`detail-stars`)
4. `Avatar` md, naam of "Jij", en de datum (`detail-author`)
5. Volledig commentaar, zonder inklappen (`detail-review`)
6. Café en stad met `location-outline` (`detail-cafe`), en `LocationRow` als er een locatie is
7. `LikeButton` (`detail-like`), met daaronder de likers als die open zijn

Niet gevonden: `detail-missing`. Fout: `detail-retry`. Een ongeldig id in de URL is ook "niet gevonden".

### Story_024: wie ratete deze topper

**Scherm:** nieuw, `app/(app)/topbier/[id].tsx`. `TopBeerCard` wordt een knop. Home geeft het begin van de periode mee, zodat lijst en kaart dezelfde ratings tellen. Ontbreekt dat, dan geldt nu min 7 dagen.

1. `ScreenHeader` "Topper van de week" (`topbeer-back`)
2. `Card raised`: biernaam (`topbeer-name`), stijl, gemiddelde (`topbeer-score`) en aantal (`topbeer-count`)
3. `HomeSection` "Wie ratete dit bier?" met `FeedCard` (`topbeer-feed`), de nieuwste eerst

Alles in één keer, zonder "Meer laden": het is maar één week. Niet gevonden: `topbeer-missing`. Fout: `topbeer-retry`.

### Story_025: likes

**`LikeButton`:** hartje van 24 in een vlak van 48 op 48, met het aantal ernaast in een eigen vlak van 48 hoog.

| Toestand | Uiterlijk |
| --- | --- |
| Niet geliket | `heart-outline` in `textSecondary` |
| Geliket | `heart` in `accent`. Vol of leeg maakt het verschil, niet alleen de kleur |
| Aantal 0 | "0" als gewone tekst, geen knop |
| Bezig | Hartje en aantal veranderen meteen. Tikken tijdens het bewaren doen niets |
| Mislukt of offline | Springt terug, met `ErrorText` onder de knop (`<id>-error`) |
| Niet beschikbaar | Geen `LikeButton`, geen melding |

**Wie likete:** het aantal op het detailscherm opent en sluit een `Card` onder de knop, met kop "Leuk gevonden door" en per persoon `Avatar` md en naam. In een feed opent het aantal het detailscherm met die kaart al open. Zo is er geen venster over het scherm nodig. Jezelf heet "Jij" en staat bovenaan. Laden: `Spinner`. Fout: `ErrorText` met `common.retry`.

**Toegankelijkheid:** het label van het hartje zegt wat een tik doet, met bier en auteur, want er staan veel hartjes in een lijst.

testID's: `feed-card-like`, `feed-card-like-count`, `detail-like`, `detail-like-count`, `detail-likers`, `liker-<user-id>`.

### Story_026: uitleg

**Scherm:** nieuw, `app/(app)/uitleg.tsx`, zonder tabbalk. Eén scherm om te scrollen, geen reeks pagina's: korter en eenvoudiger met TalkBack.

1. Eerste keer: rechtsboven `StyledButton` secondary "Overslaan" (`intro-skip`). Via Instellingen: `ScreenHeader` met terugknop (`intro-back`)
2. Titel (`Text` xl, rol `header`) en één zin
3. `Card` "Wat kan je doen?" met `BulletList`: `intro.do1` tot `intro.do4`
4. `Card` "Wat betekenen de symbolen?": per rij `Icon` 24 in `accent` en de uitleg
5. `StyledButton` primary "Aan de slag" (`intro-done`). Via Instellingen: "Sluiten" (`common.close`)

Icoon per symbool: `star`, `heart`, `add`, `location-outline`, `people-outline`, `settings-outline`.

- **Wanneer:** de app vraagt het account vers op bij Supabase, want een bewaarde login kan verouderd zijn. Tot het antwoord er is, staat Home er gewoon. Bij een fout gebeurt er niets.
- **Bewaren** gebeurt op de achtergrond, zonder spinner of foutmelding. testID van het scherm: `intro-screen`.

### Story_027: Instellingen en README

**Scherm:** `instellingen.tsx`. Bovenaan een nieuwe `Card` met kop "Profiel" (`tabs.profile`) en twee `MenuRow`: "Wijzig gebruikersnaam" (`settings-username`) en "Foto toevoegen" of "Foto wijzigen" (`settings-photo`). Ze openen Profiel met de juiste kaart al open. Er komt geen tweede formulier. Een later bezoek aan Profiel opent geen kaart. Onderaan een `Card` met `MenuRow` "Uitleg over de app" (`settings-intro`).

De README is tekst en heeft geen ontwerp nodig.

### Ontwerpprincipes

- **Progressive disclosure:** kort in de lijst, alles op het detailscherm.
- **Feedback:** een hartje reageert meteen, en een pijl of "Meer laden" toont dat er meer is.
- **Consistentie:** elke lijst gebruikt dezelfde kaart, knop en foutmelding.
- **Toegankelijkheid:** aparte knoppen met een eigen label, vorm naast kleur.

### Teksten

Bestaande sleutels blijven, zoals `add.saved`, `errors.shareFailed`, `common.retry` en `common.unknown`. `count.*` heeft een vorm `one` en `many`, hier met een schuine streep.

| Sleutel | Nederlands | Frans | Engels |
| --- | --- | --- | --- |
| `common.showMore` | Meer tonen | Afficher plus | Show more |
| `common.showLess` | Minder tonen | Afficher moins | Show less |
| `common.loadMore` | Meer laden | Charger plus | Load more |
| `common.toHome` | Naar Home | Vers l'accueil | Go to Home |
| `home.topNext` | Meer toppers tonen | Afficher plus de favoris | Show more top beers |
| `home.topOpen` | {{beer}}, gemiddeld {{score}} van 5 sterren. Toon wie dit bier ratete | {{beer}}, {{score}} étoiles sur 5 en moyenne. Voir qui a noté cette bière | {{beer}}, average {{score}} out of 5 stars. Show who rated this beer |
| `count.ratings` | {{number}} rating / {{number}} ratings | {{number}} note / {{number}} notes | {{number}} rating / {{number}} ratings |
| `cafe.header` | Café | Café | Bar |
| `cafe.ratings` | Ratings in je groepen | Notes dans tes groupes | Ratings in your groups |
| `cafe.noneText` | Niemand in je groepen ratete hier al een bier. | Personne dans tes groupes n'a encore noté de bière ici. | Nobody in your groups has rated a beer here yet. |
| `cafe.notFound` | Café niet gevonden | Café introuvable | Bar not found |
| `cafe.notFoundText` | Dit café bestaat niet of is verwijderd. | Ce café n'existe pas ou a été supprimé. | This bar does not exist or was removed. |
| `group.feed` | Ratings in deze groep | Notes dans ce groupe | Ratings in this group |
| `group.noFeedText` | Zodra iemand een bier deelt met deze groep, verschijnt het hier. | Dès que quelqu'un partage une bière avec ce groupe, elle apparaît ici. | As soon as someone shares a beer with this group, it appears here. |
| `detail.header` | Rating | Note | Rating |
| `detail.open` | Open de rating van {{name}} voor {{beer}}, {{score}} van 5 sterren | Ouvrir la note de {{name}} pour {{beer}}, {{score}} étoiles sur 5 | Open the rating by {{name}} for {{beer}}, {{score}} out of 5 stars |
| `detail.notFound` | Rating niet gevonden | Note introuvable | Rating not found |
| `detail.notFoundText` | Deze rating is verwijderd of je hebt er geen toegang toe. | Cette note a été supprimée ou tu n'y as pas accès. | This rating was removed or you do not have access to it. |
| `topBeer.header` | Topper van de week | Favori de la semaine | Top beer of the week |
| `topBeer.who` | Wie ratete dit bier? | Qui a noté cette bière ? | Who rated this beer? |
| `topBeer.period` | De laatste 7 dagen, in je groepen | Les 7 derniers jours, dans tes groupes | The last 7 days, in your groups |
| `topBeer.noneText` | Er zijn geen ratings meer van de laatste 7 dagen. | Il n'y a plus de notes des 7 derniers jours. | There are no ratings from the last 7 days anymore. |
| `topBeer.notFound` | Bier niet gevonden | Bière introuvable | Beer not found |
| `topBeer.notFoundText` | Dit bier bestaat niet of is verwijderd. | Cette bière n'existe pas ou a été supprimée. | This beer does not exist or was removed. |
| `likes.add` | Like de rating van {{name}} voor {{beer}} | Aimer la note de {{name}} pour {{beer}} | Like the rating by {{name}} for {{beer}} |
| `likes.remove` | Haal je like weg bij de rating van {{name}} voor {{beer}} | Retirer ton j'aime de la note de {{name}} pour {{beer}} | Remove your like from the rating by {{name}} for {{beer}} |
| `count.likesShow` | {{number}} like. Toon wie / {{number}} likes. Toon wie | {{number}} j'aime. Voir qui / {{number}} j'aime. Voir qui | {{number}} like. Show who / {{number}} likes. Show who |
| `likes.title` | Leuk gevonden door | Aimé par | Liked by |
| `settings.intro` | Uitleg over de app | Présentation de l'app | About the app |
| `intro.skip` | Overslaan | Passer | Skip |
| `intro.title` | Welkom bij Bierapp | Bienvenue sur Bierapp | Welcome to Bierapp |
| `intro.text` | Onthoud welke bieren je lekker vond en zie wat je vrienden drinken. | Retiens les bières que tu as aimées et vois ce que boivent tes amis. | Remember which beers you liked and see what your friends drink. |
| `intro.doTitle` | Wat kan je doen? | Que peux-tu faire ? | What can you do? |
| `intro.do1` | Rate een bier, met een foto, een café en je commentaar als je wil. | Note une bière, avec une photo, un café et ton commentaire si tu veux. | Rate a beer, with a photo, a bar and your comment if you like. |
| `intro.do2` | Maak een groep of word lid met een code van een vriend. | Crée un groupe ou rejoins-en un avec le code d'un ami. | Create a group or join one with a friend's code. |
| `intro.do3` | Zie op Home wat je groepen dronken. Tik op een rating voor meer. | Vois sur l'accueil ce que tes groupes ont bu. Appuie sur une note pour en savoir plus. | See on Home what your groups drank. Tap a rating for more. |
| `intro.do4` | Vind al je eigen bieren terug bij je ratings. | Retrouve toutes tes bières dans tes notes. | Find all your own beers under your ratings. |
| `intro.symbolsTitle` | Wat betekenen de symbolen? | Que signifient les symboles ? | What do the symbols mean? |
| `intro.star` | Een score van 1 tot 5 sterren | Une note de 1 à 5 étoiles | A score from 1 to 5 stars |
| `intro.heart` | Een like. Tik op het aantal om te zien wie. | Un j'aime. Appuie sur le nombre pour voir qui. | A like. Tap the number to see who. |
| `intro.add` | Een nieuwe rating toevoegen | Ajouter une note | Add a new rating |
| `intro.location` | Een café of een gedeelde locatie | Un café ou une position partagée | A bar or a shared location |
| `intro.groups` | Je groepen | Tes groupes | Your groups |
| `intro.settings` | Instellingen, via Profiel: weergave, taal en deze uitleg | Paramètres, via Profil : affichage, langue et cette présentation | Settings, via Profile: display, language and this guide |
| `intro.done` | Aan de slag | C'est parti | Get started |
| `errors.cafeLoad` | Het café kon niet geladen worden. Controleer je internetverbinding. | Le café n'a pas pu être chargé. Vérifie ta connexion internet. | The bar could not be loaded. Check your internet connection. |
| `errors.ratingLoad` | De rating kon niet geladen worden. Controleer je internetverbinding. | La note n'a pas pu être chargée. Vérifie ta connexion internet. | The rating could not be loaded. Check your internet connection. |
| `errors.topBeerLoad` | Het bier kon niet geladen worden. Controleer je internetverbinding. | La bière n'a pas pu être chargée. Vérifie ta connexion internet. | The beer could not be loaded. Check your internet connection. |
| `errors.likeSave` | Je like is niet aangepast. Controleer je internet en probeer opnieuw. | Ton j'aime n'a pas été modifié. Vérifie ta connexion internet et réessaie. | Your like was not changed. Check your internet and try again. |
| `errors.likersLoad` | We konden niet laden wie dit leuk vindt. Controleer je internetverbinding. | Impossible de charger qui aime cette note. Vérifie ta connexion internet. | We could not load who likes this. Check your internet connection. |
| `delete.goesLikes` | Je likes, en de likes bij je ratings | Tes j'aime, et les j'aime de tes notes | Your likes, and the likes on your ratings |
| `privacy.data.likes` | Je likes: welke rating je leuk vindt en wanneer je dat aangaf. Je kan een like weer weghalen. | Tes j'aime : quelle note tu aimes et quand tu l'as indiqué. Tu peux retirer un j'aime. | Your likes: which rating you like and when you liked it. You can remove a like. |
| `privacy.data.intro` | Dat je de uitleg van de app gezien hebt. | Le fait que tu as vu la présentation de l'app. | That you have seen the guide to the app. |
| `privacy.who.likes` | Wie een rating mag zien, ziet ook hoeveel likes ze heeft en wie ze gaf. Zit die persoon niet in een van je groepen, dan zie je geen naam. | Toute personne qui peut voir une note voit aussi le nombre de j'aime et qui les a donnés. Si cette personne n'est dans aucun de tes groupes, tu ne vois pas son nom. | Anyone who can see a rating also sees how many likes it has and who gave them. If that person is not in any of your groups, you do not see a name. |

**Aangepast:** in `privacy.deleteAll.how` komt na "ratings" ook "likes" (NL "ratings, likes, foto's", FR "tes notes, tes j'aime, tes photos", EN "ratings, likes, photos"). Versiedatum: 29 december 2026, want 28 december is al gebruikt. Development legt elke zin naast de code.

---

## 10. Controle tegen de acceptatiecriteria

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
| Story_012 | AC1, AC2, AC4, AC5, AC6 | Akkoord: layout, teksten, toestanden |
| Story_013 | AC2 tot AC6 | Privacyverklaring: versiedatum en nieuwe zinnen |
| Story_014 | AC1, AC3, AC8, AC9 | Instellingen (A) |
| Story_014 | AC2, AC4, AC6, AC10 | Paletten (B) en vlakken (C) |
| Story_014 | AC5, AC7 | Nooit alleen kleur (D) en grote letters (E) |
| Story_015 | AC1 tot AC4, AC6, AC8, AC9 | Taalkeuze, teksten en bevestigingswoord |
| Story_016 | AC1, AC3 tot AC7, AC9 | Foto beheren, profielfoto, teksten en privacytekst |
| Story_017 | AC1, AC2, AC3, AC6 tot AC9 | Foto beheren, groepsbanner, teksten en privacytekst |
| Story_018 tot Story_027 | Alle zichtbare criteria | Hoofdstuk 9, onder de naam van de story |
| Story_028 en Story_029 | Alle criteria | Hoofdstuk 12, achteraf beschreven |

## 11. Keuzes en beslissingen

De stories laten deze keuzes open. Loïc keurde K1 tot K4 goed op 22 december 2026. K5 tot K27 zijn keuzes van de designer op 28 december 2026, nog na te kijken door Loïc.

| ID | Keuze | Waarom |
| --- | --- | --- |
| K1 | Posten wacht niet op een locatie die nog geladen wordt. De rating wordt dan zonder locatie gepost | Raten blijft snel, en er wordt niets gedeeld wat de gebruiker nog niet zag |
| K2 | Zonder toestemming is er een knop "Locatie toevoegen", in plaats van meteen de vraag van Android | De gebruiker leest eerst de uitleg en beslist dan |
| K3 | De melding bij een onbekende groepscode krijgt een nieuwe tekst, ook bij het intypen | "Overtypte" klopt niet na een scan |
| K4 | De bevestiging voor het verwijderen vervangt tijdelijk de inhoud van Profiel | De uitleg staat zeker in beeld |
| K5 | De link naar de privacyverklaring verhuist naar onder het vakje | Vakje en link horen samen, en er is maar één link |
| K6 | Instellingen staat in `app/(app)`, met de tabbalk erbij | Je ziet meteen dat ook de tabbalk verandert |
| K7 | De taalkeuze op login is één knop die opent, geen drie knoppen | Drie talen naast elkaar passen niet op 360 px |
| K8 | Voorbeeldtekst staat in zwart-wit boven het veld | Zonder grijs lijkt ze op ingevulde tekst |
| K9 | Uitgeschakeld is in zwart-wit een streepjesrand | Doorzichtigheid en grijs mogen niet |
| K10 | Fouten, toasts en gekozen opties krijgen ook in Normaal een icoon | Nodig voor BR-51, toegelaten door AC10 |
| K11 | Tablabels, grote titels en initialen groeien maar beperkt mee | Anders worden woorden afgekapt of gebroken. Gewone tekst groeit wel volledig mee |
| K12 | De QR-code is ook in Normaal zuiver zwart op wit | BR-52 geldt voor elke weergave |
| K13 | Eén nieuw component `PhotoManager` voor profielfoto en banner. `PhotoField` blijft zoals het is | Beheren werkt overal gelijk, en Toevoegen loopt geen risico |
| K14 | Een gekozen foto wordt meteen bewaard, zonder voorbeeld | Minder tikken. Vervangen kan altijd |
| K15 | Verwijderen vraagt geen bevestiging | Er zijn al twee tikken nodig, en een foto is snel opnieuw gekozen |
| K16 | Op Profiel is hoogstens één kaart open | Het scherm blijft rustig |
| K17 | Tijdens het bewaren van een foto zijn "Uitloggen" en "Account verwijderen" uit | Zo blijft er geen foto achter na het verwijderen van het account |
| K18 | De knop kijkt of er een foto bewaard is, niet of ze laadt | Een foto die niet laadt, moet je nog kunnen verwijderen |
| K19 | De terugknop houdt zijn dekkend vlak, zonder verloop over de foto | Leesbaar op elke foto, in elke weergave |
| K20 | De privacytekst zegt ook dat een oud bestand kan blijven staan als het verwijderen mislukt | Zo werkt het volgens ADR006 |
| K21 | De kaart is geen knop, wel een vlak erin. De reviewtekst staat erbuiten, maar een tik erop opent ook het detail | Knoppen in een knop werken niet met TalkBack en op web |
| K22 | "Meer laden" is een knop, niet vanzelf bij het scrollen | Eenvoudig, en de gebruiker bepaalt zelf |
| K23 | De feed van een groep staat onder de leden. Vervangen op 29 december 2026: de leden staan in een pop-up (hoofdstuk 12) | Anders zijn leden en code onvindbaar onder een lange lijst |
| K24 | De likers staan in een kaart op het detailscherm, ook vanuit de feed | Geen extra venster of scherm nodig |
| K25 | De uitleg is één scherm zonder tabbalk | Korter dan een reeks pagina's, en er zijn duidelijke uitgangen |
| K26 | Instellingen opent de bestaande kaarten op Profiel | Geen tweede formulier om te onderhouden |
| K27 | Terug volgt de volgorde van bezoek, ook tussen tabs met de Android-knop | Nodig om van een detail terug te keren naar waar je was |

**Beslist:** OQ-02, het contactadres in de privacyverklaring is loic.bruyninckx@gmail.com (Loïc, 22 december 2026). Dit vervangt het invulveld `[CONTACTADRES]` uit `stories.md` en `taak-6c.md`.

---

## 12. Groepsscherm, periode en inlogpagina (achteraf beschreven)

**Beschreven op 29 december 2026, na de bouw.** Story_028, Story_029 en de wijziging aan de inlogpagina zijn niet vooraf ontworpen, en dit hoofdstuk is niet apart goedgekeurd. Het beschrijft de schermen zoals ze gebouwd zijn (`ef8a6c4`, `39fbf2b` en `8d307c2`). Waar het afwijkt van hoofdstuk 2 tot 11, geldt dit hoofdstuk.

### Nieuwe en aangepaste componenten

| Component | Wat | Voor |
| --- | --- | --- |
| `src/components/PopUp.tsx` (nieuw) | Kaart boven het scherm, met titel, kruisje en inhoud die kan scrollen | Story_028 |
| `primitives/ScrollTopButton` (nieuw) | Ronde knop om terug naar boven te gaan | Story_029 |
| `primitives/Screen` | `showScrollTop` toont die knop | Story_029 |
| `primitives/Text` | Maat `heading` (24), tussen lg en xl | Story_028 |
| `StyledButton` | Maat `sm` (48 hoog) en `isExpanded` voor de schermlezer | Story_028 |
| `GroupBanner` | Potlood rechtsboven, met `BackButton` | Story_028 |
| `PhotoManager` | Alleen nog de open kaart. Het scherm heeft zelf de knop: een potlood bij de banner, de bestaande knop op Profiel | Story_028 |
| `GroupQrCode` | 200 breed, met een lichte rand van 40 | Story_028 |
| `TopBeerRow` | Zonder pijl | Story_029 |
| `AvatarStack`, `LoginHero` | Verwijderd | Story_028, inlogpagina |

In `src/theme/colors.ts` kwam `overlay` erbij, het vlak achter een pop-up. In Normaal schemert het scherm erdoor, in zwart-wit is het dekkend.

### Story_028: een korter groepsscherm

**Scherm:** `app/(app)/groepen/[id].tsx`.

**Layout, van boven naar onder**

1. `GroupBanner` met de terugknop linksboven. De maker ziet rechtsboven een potlood
2. Na een tik op het potlood: de kaart van `PhotoManager`, onder de banner. Zolang ze open is, is het potlood weg
3. `Row`: links de groepsnaam (`Text` heading, rol `header`) met daaronder het aantal leden, onderstreept en met `chevron-forward`. Rechts `StyledButton` primary sm "Toevoegen"
4. Alleen als de uitnodiging open is: `Card dashed` met de code, "Kopieer", de QR-code en de bestaande uitleg. De knop erboven is dan secondary en heet "Sluiten"
5. `HomeSection` "Ratings in deze groep" met `RatingFeed`

De uitnodiging en de pop-up zijn dicht als je de groep opent.

**Pop-up met leden:** `PopUp` "Leden", met een `MemberRow` per lid. De kaart staat in het midden, is hoogstens 480 breed en scrolt als ze niet past. Sluiten kan met het kruisje, een tik ernaast, de Android-terugknop of Escape.

**Toestanden**

- **Laden:** de banner met het icoon en de terugknop, met `Skeleton` en `CardSkeleton` eronder. Potlood, "Toevoegen" en leden komen pas als de groep geladen is.
- **Leeg:** zonder ratings `EmptyState` "Nog geen ratings", met "Zodra iemand een bier deelt met deze groep, verschijnt het hier.". De pop-up is nooit leeg, want je bent zelf lid.
- **Fout:** laadt de groep niet, dan `ScreenHeader` met `DetailStatus`. Mislukt alleen de feed, dan `ErrorText` met "Opnieuw proberen" op de plaats van de lijst.
- **Offline:** is de groep al geladen, dan blijven de code, de QR-code en de leden te openen.
- **Geweigerd:** zie Story_017.

**Teksten**

| Sleutel | Nederlands | Frans | Engels |
| --- | --- | --- | --- |
| `group.invite` | Toevoegen | Ajouter | Add |
| `group.inviteLabel` (schermlezer) | Vrienden toevoegen | Ajouter des amis | Add friends |
| `group.inviteClose` (schermlezer) | Uitnodiging sluiten | Fermer l'invitation | Close invitation |

Hergebruikt: `common.close`, `group.members`, `count.members`, `group.bannerAdd` en `group.bannerChange`. De laatste twee zijn nu het label van het potlood.

**Toegankelijkheid**

- Elke knop is minstens 48 hoog, met label en rol `button`. "Toevoegen" meldt ook of de uitnodiging open is.
- De titel van de pop-up krijgt de focus van de schermlezer. De achtergrond is geen stop voor de schermlezer of de Tab-toets.
- Focusvolgorde: terugknop, potlood, banner, naam, leden, "Toevoegen".
- **Grote letters:** "Toevoegen" staat onder de naam en "Kopieer" onder de code.
- testID's: `group-banner-edit` (blijft), `group-members-button`, `group-members`, `group-members-close`, `group-members-backdrop`, `group-invite-button`.

**Zwart-wit:** het potlood en het kruisje hebben een vol vlak met rand 2, zoals de terugknop. De kaart van de pop-up heeft rand 2, en het scherm erachter is niet te zien.

**Open punt:** N80, in de PWA sluit de terugknop van de browser de pop-up niet.

**Ontwerpprincipes**

- **Progressive disclosure:** code en leden verschijnen pas na een tik.
- **Helderheid en eenvoud:** de ratings staan hoger op het scherm.
- **Consistentie:** potlood en kruisje zien eruit als de terugknop.

### Story_029: periode op Home en kleine verbeteringen

#### Periode op Home

**Scherm:** `app/(app)/index.tsx`, naast de titel "Recent". Bij grote letters eronder.

**Layout:** `Row scroll` met vijf `ChoiceChip` accent: Altijd, Dag, Week, Maand en Jaar. Home begint met Altijd. De feed komt altijd uit al je groepen.

**Toestanden**

- **Laden:** een andere periode maakt de feed leeg en toont `CardSkeleton`. De rest van Home blijft staan.
- **Leeg:** `EmptyState` met de tekst hieronder en de bestaande knop om een bier te raten. Bij Altijd blijft de bestaande tekst.
- **Fout of offline:** `ErrorText` met "Opnieuw proberen", voor de gekozen periode.
- **Geweigerd:** n.v.t., er is geen toestemming nodig.
- **Bewaard:** "Meer laden", vernieuwen en terugkeren houden de periode. Na het sluiten van de app is het weer Altijd.

| Sleutel | Nederlands | Frans | Engels |
| --- | --- | --- | --- |
| `home.period.all` | Altijd | Toujours | All time |
| `home.period.day` | Dag | Jour | Day |
| `home.period.week` | Week | Semaine | Week |
| `home.period.month` | Maand | Mois | Month |
| `home.period.year` | Jaar | Année | Year |
| `home.noPeriodTitle` | Geen ratings in deze periode | Aucune note sur cette période | No ratings in this period |
| `home.noPeriodText` | Kies een langere periode, of rate zelf een bier. | Choisis une période plus longue, ou note une bière. | Choose a longer period, or rate a beer yourself. |

**Toegankelijkheid:** elke chip is minstens 48 hoog, met zijn tekst als label en rol `checkbox`. testID's: `feed-period-all`, `-day`, `-week`, `-month` en `-year`.

**Zwart-wit:** de gekozen periode is een vol vlak met een vinkje, de andere zijn leeg met rand 2. Het vinkje staat er ook in Normaal.

**Open punt:** N83, de schermlezer noemt de perioden selectievakjes en zegt niet waarvoor ze dienen.

#### Knop naar boven

**Scherm:** Home, groepsdetail, Mijn ratings, café en topbier.

- `ScrollTopButton`, rechtsonder op 16 van de rand, 48 op 48, met `arrow-up` in `text` op `surfaceRaised` en een rand in `accent`.
- Verschijnt als je meer dan 400 px naar beneden bent. Een tik schuift naar boven, daarna verdwijnt de knop.
- Laden, leeg, fout, geweigerd en offline: n.v.t., de knop hangt alleen af van het scrollen.
- Label `common.toTop`: "Terug naar boven" (FR "Retour en haut", EN "Back to top"), rol `button`. testID `scroll-top`.
- **Zwart-wit:** rand 2 in plaats van 1.
- **Open punt:** N81, onderaan bedekt de knop een deel van de laatste rating.

#### Toppers, reviews en Bier raten

- **Toppers:** de pijl is weg, je veegt door de rij. Passen niet alle kaarten, dan blijft 40% van de volgende zichtbaar, bij grote letters 20%. Laden, leeg en fout blijven gelijk. **Open punt:** N82, op een computer zijn niet alle toppers met de muis te bereiken.
- **Reviews:** geen aanhalingstekens meer, in de lijsten en op het detailscherm.
- **Bier raten (`toevoegen.tsx`):** "(optioneel)" is weg bij Foto, Review, Café, Brouwerij en Stijl, in de drie talen. Verplichte velden houden hun `*`, met de bestaande uitleg bovenaan. De voorbeeldtekst van de review is "Hoe smaakt hij?".
- Geen eigen regels voor zwart-wit: hoofdstuk 7C blijft gelden.

**Ontwerpprincipes**

- **Helderheid en eenvoud:** minder tekens en teksten rond wat je leest of invult.
- **Feedback:** een vinkje toont de gekozen periode, en een lege periode zegt dat ze leeg is.
- **Consistentie:** de knop naar boven is op de vijf schermen dezelfde.

### Inlogpagina

Losse wijziging zonder story (`8d307c2`). Het vak met "@ Je stamcafé" (`LoginHero`) is weg van `app/login.tsx`, met de tekst `login.heroCafe`. Onder de taalkeuze volgt nu meteen de titel. De rest van het scherm blijft gelijk.

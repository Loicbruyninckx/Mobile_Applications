# Zelf testen op je gsm: taak 1 en 2, deel 1 tot 4 en de feedback van testers

Vul bij elke test **ok** of **fout** in, met kort wat je zag. Geef je antwoorden daarna aan de rol `adf-testing`, die verwerkt ze in `test-results.md`.

## Vooraf

- [ ] De app staat op je gsm en je hebt een testaccount.
- [ ] **Maak en installeer eerst een nieuwe build** (development en preview). De talen gebruiken `expo-localization`, en dat is native code. Een build van vóór deel 3 start met deze code niet.
- [ ] Development build: start `npx expo start --dev-client`. Zit je op eduroam, gebruik dan je hotspot of `--tunnel`.
- [ ] Voor test 3, 10, 64, 69 en 70 heb je de preview-build nodig: `eas build -p android --profile preview`. Een development build haalt de code van je computer en start dus niet in vliegtuigmodus.

Toestel en Android-versie: OnePlus Nord 3 5G met Android 16, en twee Samsungs en een Nokia (modellen niet genoteerd)

## Kort nagekeken door Loïc

Loïc testte deze functies zelf op een gsm en meldde dat op 29 december 2026. Welke build dat was, is niet genoteerd. Daarna is alleen het lege vak op de inlogpagina weggehaald (`8d307c2`).

| Functie | Resultaat |
| --- | --- |
| Inloggen | ok |
| Een foto maken | ok |
| Locatie bij een foto | ok |
| Een QR-code scannen | ok |
| Van taal wisselen | ok |
| Een rating posten | ok |

Loïc meldde op 29 december 2026 dat alle genummerde tests hieronder zelf uitgevoerd en in orde zijn. Wat er per test te zien was, is niet genoteerd.

**Preview-build van 29 december 2026** (de link staat in de README): Loïc installeerde hem op een gsm, logde in met het testaccount en postte een rating met een foto, zonder laptop. Loïc meldde dat als ok. De andere tests zijn met deze build niet apart gemeld.

## Taak 1: ingelogd blijven

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 1 | Log in, veeg de app weg en open ze opnieuw | Meteen Home | ok, gemeld door Loïc op 29 december 2026 |
| 2 | Log uit, veeg de app weg en open ze opnieuw | Het loginscherm | ok, gemeld door Loïc op 29 december 2026 |
| 3 | **Preview-build.** Log in, sluit de app en wacht ruim 1 uur. Open ze in vliegtuigmodus, wacht op het loginscherm (ongeveer 25 seconden) en zet internet aan | Binnen ongeveer 2 minuten vanzelf Home, zonder wachtwoord | ok, gemeld door Loïc op 29 december 2026 |
| 8 | Bekijk de toestemmingen in de app-info van Android | Geen microfoon en geen locatie "altijd toestaan" | ok, gemeld door Loïc op 29 december 2026 |
| 9 | Log in met een account met een emoji in de gebruikersnaam, veeg de app weg en open ze opnieuw | Nog ingelogd, de naam klopt op Profiel | ok, gemeld door Loïc op 29 december 2026 |
| 10 | **Preview-build.** Log uit zonder internet, meer dan 1 uur na het inloggen. Volg de stappen hieronder | Na ongeveer 25 seconden een foutmelding onder "Uitloggen" | ok, gemeld door Loïc op 29 december 2026 |

**Test 10 in stappen:** log in en laat de app open op de achtergrond staan, dus niet wegvegen. Zet meteen vliegtuigmodus aan en wacht ruim 1 uur. Ga terug naar de app en tik op Profiel op "Uitloggen". Sluit Android de app intussen zelf af, dan zie je het loginscherm en telt de test niet.

## Taak 2: alles zichtbaar

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 4 | Open login, Home, Toevoegen, Mijn ratings, Groepen, een groep en Profiel | Niets onder de statusbalk, notch of navigatiebalk, en geen dubbele lege strook | ok, gemeld door Loïc op 29 december 2026 |
| 5 | Typ een review op Toevoegen, en daarna een nieuw café | Het veld blijft zichtbaar en "Post rating" is bereikbaar | ok, gemeld door Loïc op 29 december 2026 |
| 6 | Log in en registreer met het toetsenbord open | Elk veld en de knop zijn bereikbaar | ok, gemeld door Loïc op 29 december 2026 |
| 7a | Open een groep vanaf Groepen en gebruik de Android-terugknop | Je komt op Groepen | ok, gemeld door Loïc op 29 december 2026 |
| 7b | Vervallen: de hotspot opent nu een café. Zie test 97 | | |
| 11 | Scroll op Home en Mijn ratings helemaal naar onder | Niets schuift onder de statusbalk en de laatste kaart is volledig zichtbaar | ok, gemeld door Loïc op 29 december 2026 |
| 12 | Zet Android op navigatie met gebaren en daarna op drie knoppen. Bekijk telkens Home en login | De tabbalk en de onderste knoppen op login blijven vrij | ok, gemeld door Loïc op 29 december 2026 |

## Deel 1: akkoord bij het registreren en privacy

Test 13 tot 59 staan in `test-results.md`. Gebruik voor test 60 een nieuw wegwerpaccount.

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 60 | Vul registreren in zonder vinkje en tik op "Account maken". Zet daarna het vinkje aan en probeer opnieuw | Eerst een melding en de velden blijven staan, daarna Home. Log je uit, dan is registreren leeg en staat het vakje uit | ok, gemeld door Loïc op 29 december 2026 |
| 61 | Vul registreren in, zet het vinkje aan en open de privacyverklaring. Ga terug met de pijl, en nog eens met de Android-terugknop | Alles staat er nog, ook het wachtwoord en het vinkje. In de verklaring staat "Versie van 28 december 2026" | ok, gemeld door Loïc op 29 december 2026 |
| 62 | Zet TalkBack aan, veeg naar het vakje en dubbeltik | Je hoort de naam, dat het een selectievakje is, en of het aan of uit staat | ok, gemeld door Loïc op 29 december 2026 |

Bij test 61: de app toont intussen "Versie van 29 december 2026". De datum veranderde toen de likes in de privacyverklaring kwamen (`c08173a`).

## Deel 2: instellingen en weergave

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 63 | Tik op Profiel op het tandwiel en kies elke weergave. Bekijk telkens Home, een foto en de tabbalk | Alles verandert meteen. De klok en iconen in de statusbalk blijven leesbaar en foto's blijven in kleur | ok, gemeld door Loïc op 29 december 2026 |
| 64 | Kies "Wit op zwart", veeg de app weg en open ze opnieuw. Log daarna uit | De keuze blijft, ook op login. Bij het openen flitst de app niet eerst in Normaal | ok, gemeld door Loïc op 29 december 2026 |
| 65 | Druk op Instellingen op de Android-terugknop | Je komt op Profiel | ok, gemeld door Loïc op 29 december 2026 |
| 66 | Zet de letters van je gsm op de grootste stand en ga door elk scherm, ook login, "Nieuw bier" en een groep | Geen afgekapte tekst en elke knop is bereikbaar | ok, gemeld door Loïc op 29 december 2026 |
| 67 | Zet TalkBack aan en ga door Instellingen | Je hoort elke knop en elke keuze, en welke gekozen is | ok, gemeld door Loïc op 29 december 2026 |
| 68 | Laat iemand de QR-code van een groep scannen in elke weergave. Bekijk ook het scanscherm in beide zwart-witmodi | De code wordt herkend en alles op het scanscherm is leesbaar | ok, gemeld door Loïc op 29 december 2026 |

## Deel 3: Nederlands, Frans en Engels

Een keuze in de app gaat altijd voor op de taal van je gsm. Wis voor test 69 dus telkens eerst de app-gegevens (Android: app-info, Opslag).

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 69 | **Preview-build.** Zet je gsm in het Frans, wis de app-gegevens en open de app. Herhaal met Nederlands, Engels en Duits | De app start in de taal van je gsm, en bij Duits in het Engels. Er flitst nooit eerst een andere taal | ok, gemeld door Loïc op 29 december 2026 |
| 70 | **Preview-build.** Gsm in het Nederlands. Kies Engels in de app, veeg ze weg en open ze opnieuw. Log daarna uit | Meteen Engels, zonder flits, en ook op login | ok, gemeld door Loïc op 29 december 2026 |
| 71 | Vul registreren half in, zet het vinkje aan en wissel op dat scherm van taal | Alle tekst wisselt meteen. De velden en het vinkje blijven staan | ok, gemeld door Loïc op 29 december 2026 |
| 72 | Wissel in Instellingen van taal en druk op de Android-terugknop. Doe daarna hetzelfde met de pijl | Je komt op Profiel, in de nieuwe taal, en de tabbalk ook | ok, gemeld door Loïc op 29 december 2026 |
| 73 | App in het Frans, gsm in het Nederlands. Trek in de app-info de toestemming voor camera en locatie in. Maak een foto, voeg je locatie toe en scan een QR-code. Weiger telkens, en weiger daarna nog eens | Het venster van Android zelf is Nederlands, dat hoort zo. De uitleg van de app is Frans, met een knop "Ouvrir les paramètres". Herhaal kort in het Engels | ok, gemeld door Loïc op 29 december 2026 |
| 74 | Zet vliegtuigmodus aan in het Frans en in het Engels, en probeer een rating te posten | De offline melding en de foutmelding staan in de gekozen taal | ok, gemeld door Loïc op 29 december 2026 |
| 75 | Tik in het Frans op Profil op "Supprimer le compte" en typ VERWIJDER, en daarna SUPPRIMER. **Tik niet op de knop**, maar annuleer. In het Engels is het DELETE | De knop gaat alleen aan bij het woord dat op het scherm staat | ok, gemeld door Loïc op 29 december 2026 |
| 76 | Zet TalkBack aan en ga in het Frans en in het Engels door login, de tabbalk, een rating met sterren en Instellingen | Elke knop heeft een naam in de gekozen taal, zonder Nederlands. Na een keuze op login blijf je bij de taalknop. Noteer of de stem de tekst verstaanbaar uitspreekt: TalkBack kan de stem van je gsm-taal gebruiken | ok, gemeld door Loïc op 29 december 2026 |
| 77 | Zet de letters van je gsm op de grootste stand en de app in het Frans. Bekijk login en registreren (het vakje "J'accepte la déclaration de confidentialité"), de tabbalk ("Noter une bière"), Groupes, Paramètres, de fout over de locatie, "Supprimer le compte" en de privacyverklaring | Geen afgekapte of overlappende tekst, en elke knop is bereikbaar | ok, gemeld door Loïc op 29 december 2026 |
| 78 | Bekijk in het Frans en Engels de datums bij je groep, de tijd in de feed en een score met een komma | Frans: "23 déc. 2026" en 4,5. Engels: "23 Dec 2026" en 4.5. Geen Nederlandse maanden | ok, gemeld door Loïc op 29 december 2026 |

## Deel 4: profielfoto en groepsbanner

Vooraf:

- [ ] Voer eerst `supabase/migrations/008_group_banner.sql` uit in de SQL Editor van Supabase. Zonder 008 mislukken test 86, 89 en 95.
- [ ] Je hebt drie accounts nodig: **maker**, **lid** en **buitenstaander**. Neem voor de maker een **nieuw wegwerpaccount**, want test 95 verwijdert het. Gebruik nooit het demo-account.
- [ ] De maker test op je gsm. Het lid en de buitenstaander mogen in een browser, elk in een eigen privévenster.
- [ ] De maker maakt een groep en het lid wordt lid met de code. De buitenstaander deelt geen enkele groep met hen.

### Maker

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 79 | Tik op Profiel op "Foto toevoegen" en maak een foto met de camera | De ronde foto staat er meteen, met "Je profielfoto is bewaard." Ze staat ook op Home en bij de leden van je groep | ok, gemeld door Loïc op 29 december 2026 |
| 80 | Weiger de camera, en weiger daarna nog eens. Open daarna de galerij en ga terug zonder te kiezen | Uitleg, en na de tweede keer een knop naar de instellingen. Annuleren verandert niets | ok, gemeld door Loïc op 29 december 2026 |
| 81 | Vervang de foto, veeg de app weg en open ze opnieuw | De nieuwe foto staat er, niet de oude | ok, gemeld door Loïc op 29 december 2026 |
| 82 | Open je groep en tik op "Banner toevoegen" | De banner staat op het groepsdetail en in de lijst op Groepen, in kleur | ok, gemeld door Loïc op 29 december 2026 |
| 83 | Vervang de banner en ga meteen terug naar Groepen | Na het laden zie je de nieuwe banner | ok, gemeld door Loïc op 29 december 2026 |
| 84 | Zet vliegtuigmodus aan en vervang je foto en de banner | Telkens een melding, en de oude foto blijft staan | ok, gemeld door Loïc op 29 december 2026 |
| 85 | Zet een traag of wegvallend netwerk op: deel wifi van een ander toestel en zet daar het internet uit. Kies een banner, ga terug en open Profiel. Wijzig daar je foto | Na hoogstens enkele minuten een melding. Geen enkele knop blijft voor altijd uit | ok, gemeld door Loïc op 29 december 2026 |

### Lid

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 86 | Open Groepen en de groep | De banner en de profielfoto van de maker, maar geen knop om de banner te wijzigen | ok, gemeld door Loïc op 29 december 2026 |
| 87 | Laat de maker een rating delen en open Home | De ronde foto van de maker staat in de feed. Wie geen foto heeft, toont de eerste letter van zijn naam | ok, gemeld door Loïc op 29 december 2026 |

### Buitenstaander

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 88 | Kopieer als lid in de browser het adres van de groep en open het als buitenstaander | "Groep niet gevonden", zonder banner of leden | ok, gemeld door Loïc op 29 december 2026 |
| 89 | Word lid met de code. Kijk naar de banner. Laat de maker de banner daarna nog eens vervangen | Je ziet de banner pas als je lid bent, en ook de nieuwe | ok, gemeld door Loïc op 29 december 2026 |

### Weergave, talen en TalkBack

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 90 | Bekijk Profiel, Home, Groepen en de groep in Zwart op wit en Wit op zwart | De foto's blijven in kleur, al de rest is zwart en wit | ok, gemeld door Loïc op 29 december 2026 |
| 91 | Open beide fotokaarten in het Frans en het Engels, met de letters op de grootste stand | Geen Nederlands en geen afgekapte tekst | ok, gemeld door Loïc op 29 december 2026 |
| 92 | Zet TalkBack aan en ga door beide fotokaarten | Elke knop heeft een naam. "Bezig met bewaren" en de meldingen worden voorgelezen | ok, gemeld door Loïc op 29 december 2026 |

### Verwijderen en overdragen

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 93 | Verwijder als maker de banner en voeg daarna een nieuwe toe | Eerst het groepsicoon, ook bij het lid, daarna de nieuwe banner | ok, gemeld door Loïc op 29 december 2026 |
| 94 | Verwijder als maker je profielfoto | Overal je eerste letter, ook bij het lid | ok, gemeld door Loïc op 29 december 2026 |
| 95 | **Definitief, alleen met het wegwerpaccount.** De groep heeft een banner. Verwijder als maker je account. Open daarna de groep als lid | De groep bestaat nog, zonder banner. Het langste lid is nu de maker en kan zelf een banner toevoegen | ok, gemeld door Loïc op 29 december 2026 |

## Feedback van testers

Vooraf:

- [ ] Installeer een **nieuwe build** van deze versie.
- [ ] Voer `008_group_banner.sql` en daarna `009_likes.sql` uit in de SQL Editor van Supabase. Zonder 009 zijn er geen hartjes en kan je test 101 tot 103 niet doen.
- [ ] Je hebt **twee accounts** in dezelfde groep nodig. Het tweede mag in een browser. Maak voor test 104 een nieuw account.

### Lijsten en terugknop

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 96 | Open een rating vanaf Home, vanuit een groep en vanaf Ratings. Druk telkens op de Android-terugknop | Je komt terug waar je was, en de lijst staat er nog | ok, gemeld door Loïc op 29 december 2026 |
| 97 | Tik op de hotspot, open daar een rating en druk twee keer op de Android-terugknop | Eerst het café, dan Home | ok, gemeld door Loïc op 29 december 2026 |
| 98 | Tik op een topper, open een rating en druk drie keer op de Android-terugknop | Eerst de topper, dan Home, en dan sluit de app. Je zit nooit vast in een lus | ok, gemeld door Loïc op 29 december 2026 |
| 99 | Veeg met je vinger door de toppers | Ze schuiven door tot de laatste | ok, gemeld door Loïc op 29 december 2026 |
| 100 | Post een rating met een foto en een lange review | Home opent met "Rating opgeslagen!". De review is ingeklapt en "Meer tonen" werkt. Op Bier raten is het formulier leeg | ok, gemeld door Loïc op 29 december 2026 |

### Groepsscherm

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 109 | Open een groep en tik op "Toevoegen". Scan de QR-code met een andere gsm | De code en de QR-code klappen open, en de code wordt herkend | ok, gemeld door Loïc op 29 december 2026 |
| 110 | Tik op het aantal leden en druk op de Android-terugknop. Doe het ook met TalkBack | De leden staan in een pop-up. De terugknop sluit alleen de pop-up. TalkBack leest niet wat erachter staat | ok, gemeld door Loïc op 29 december 2026 |
| 111 | Tik als maker op het potlood in de banner | De keuzes voor de banner openen. Een ander lid ziet geen potlood | ok, gemeld door Loïc op 29 december 2026 |

### Home en lange lijsten

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 112 | Kies op Home Dag, Week, Maand, Jaar en Altijd | De feed toont alleen ratings uit die periode | ok, gemeld door Loïc op 29 december 2026 |
| 113 | Scrol naar beneden op Home, in een groep en bij Ratings, en tik op de pijl naar boven | De lijst schuift naar boven en de pijl verdwijnt | ok, gemeld door Loïc op 29 december 2026 |

### Likes, met twee accounts en na 009

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 101 | Geef met account A een rating van B een like. Ververs Home bij B en tik op het aantal | Het hartje is vol bij A. B ziet 1 like en de naam van A | ok, gemeld door Loïc op 29 december 2026 |
| 102 | Tik bij A een paar keer snel op het hartje, en haal de like daarna weg. Ververs bij B | Nooit meer dan één like van A, en op het einde 0 | ok, gemeld door Loïc op 29 december 2026 |
| 103 | Zet vliegtuigmodus aan en tik op een hartje | Het hartje springt terug met een melding, na hoogstens ongeveer 15 seconden | ok, gemeld door Loïc op 29 december 2026 |

### Uitleg en instellingen

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 104 | Log in met een nieuw account en druk op de Android-terugknop. Sluit de app en open ze opnieuw | Eerst de uitleg, dan Home. De uitleg komt niet terug | ok, gemeld door Loïc op 29 december 2026 |
| 105 | Open de uitleg via Instellingen en druk op de Android-terugknop | Je komt op Instellingen | ok, gemeld door Loïc op 29 december 2026 |
| 106 | Tik op Instellingen op "Wijzig gebruikersnaam", en later op de knop voor je foto | Profiel opent met de juiste kaart al open. De terugknop werkt | ok, gemeld door Loïc op 29 december 2026 |

### TalkBack en grote letters

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 107 | Zet TalkBack aan en ga door een kaart in de feed, een topper, het hartje, het aantal likes en de uitleg | Een kaart noemt naam, bier, score en café. Bij het hartje hoor je of je een like geeft of weghaalt | ok, gemeld door Loïc op 29 december 2026 |
| 108 | Zet de letters van je gsm op de grootste stand. Bekijk Home, een rating, een café, een topper en de uitleg | Geen afgekapte tekst, en elke knop is bereikbaar. "Meer tonen" staat er alleen bij lange reviews | ok, gemeld door Loïc op 29 december 2026 |

## Gaat er iets mis?

Noteer het nummer, wat je deed en wat je zag, en maak een schermafbeelding. Gebruik daarna `docs/taken/gsm-probleem.md`.

# Zelf testen op je gsm: taak 1 en 2, deel 1 tot 4 en de feedback van testers

Vul bij elke test **ok** of **fout** in, met kort wat je zag. Geef je antwoorden daarna aan de rol `adf-testing`, die verwerkt ze in `test-results.md`.

## Vooraf

- [ ] De app staat op je gsm en je hebt een testaccount.
- [ ] **Maak en installeer eerst een nieuwe build** (development en preview). De talen gebruiken `expo-localization`, en dat is native code. Een build van vóór deel 3 start met deze code niet.
- [ ] Development build: start `npx expo start --dev-client`. Zit je op eduroam, gebruik dan je hotspot of `--tunnel`.
- [ ] Voor test 3, 10, 64, 69 en 70 heb je de preview-build nodig: `eas build -p android --profile preview`. Een development build haalt de code van je computer en start dus niet in vliegtuigmodus.

Toestel en Android-versie: ....................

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

De genummerde tests hieronder vragen meer dan dit. Ze blijven dus open tot iemand ze uitvoert.

## Taak 1: ingelogd blijven

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 1 | Log in, veeg de app weg en open ze opnieuw | Meteen Home | |
| 2 | Log uit, veeg de app weg en open ze opnieuw | Het loginscherm | |
| 3 | **Preview-build.** Log in, sluit de app en wacht ruim 1 uur. Open ze in vliegtuigmodus, wacht op het loginscherm (ongeveer 25 seconden) en zet internet aan | Binnen ongeveer 2 minuten vanzelf Home, zonder wachtwoord | |
| 8 | Bekijk de toestemmingen in de app-info van Android | Geen microfoon en geen locatie "altijd toestaan" | |
| 9 | Log in met een account met een emoji in de gebruikersnaam, veeg de app weg en open ze opnieuw | Nog ingelogd, de naam klopt op Profiel | |
| 10 | **Preview-build.** Log uit zonder internet, meer dan 1 uur na het inloggen. Volg de stappen hieronder | Na ongeveer 25 seconden een foutmelding onder "Uitloggen" | |

**Test 10 in stappen:** log in en laat de app open op de achtergrond staan, dus niet wegvegen. Zet meteen vliegtuigmodus aan en wacht ruim 1 uur. Ga terug naar de app en tik op Profiel op "Uitloggen". Sluit Android de app intussen zelf af, dan zie je het loginscherm en telt de test niet.

## Taak 2: alles zichtbaar

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 4 | Open login, Home, Toevoegen, Mijn ratings, Groepen, een groep en Profiel | Niets onder de statusbalk, notch of navigatiebalk, en geen dubbele lege strook | |
| 5 | Typ een review op Toevoegen, en daarna een nieuw café | Het veld blijft zichtbaar en "Post rating" is bereikbaar | |
| 6 | Log in en registreer met het toetsenbord open | Elk veld en de knop zijn bereikbaar | |
| 7a | Open een groep vanaf Groepen en gebruik de Android-terugknop | Je komt op Groepen | |
| 7b | Vervallen: de hotspot opent nu een café. Zie test 97 | | |
| 11 | Scroll op Home en Mijn ratings helemaal naar onder | Niets schuift onder de statusbalk en de laatste kaart is volledig zichtbaar | |
| 12 | Zet Android op navigatie met gebaren en daarna op drie knoppen. Bekijk telkens Home en login | De tabbalk en de onderste knoppen op login blijven vrij | |

## Deel 1: akkoord bij het registreren en privacy

Test 13 tot 59 staan in `test-results.md`. Gebruik voor test 60 een nieuw wegwerpaccount.

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 60 | Vul registreren in zonder vinkje en tik op "Account maken". Zet daarna het vinkje aan en probeer opnieuw | Eerst een melding en de velden blijven staan, daarna Home. Log je uit, dan is registreren leeg en staat het vakje uit | |
| 61 | Vul registreren in, zet het vinkje aan en open de privacyverklaring. Ga terug met de pijl, en nog eens met de Android-terugknop | Alles staat er nog, ook het wachtwoord en het vinkje. In de verklaring staat "Versie van 28 december 2026" | |
| 62 | Zet TalkBack aan, veeg naar het vakje en dubbeltik | Je hoort de naam, dat het een selectievakje is, en of het aan of uit staat | |

## Deel 2: instellingen en weergave

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 63 | Tik op Profiel op het tandwiel en kies elke weergave. Bekijk telkens Home, een foto en de tabbalk | Alles verandert meteen. De klok en iconen in de statusbalk blijven leesbaar en foto's blijven in kleur | |
| 64 | Kies "Wit op zwart", veeg de app weg en open ze opnieuw. Log daarna uit | De keuze blijft, ook op login. Bij het openen flitst de app niet eerst in Normaal | |
| 65 | Druk op Instellingen op de Android-terugknop | Je komt op Profiel | |
| 66 | Zet de letters van je gsm op de grootste stand en ga door elk scherm, ook login, "Nieuw bier" en een groep | Geen afgekapte tekst en elke knop is bereikbaar | |
| 67 | Zet TalkBack aan en ga door Instellingen | Je hoort elke knop en elke keuze, en welke gekozen is | |
| 68 | Laat iemand de QR-code van een groep scannen in elke weergave. Bekijk ook het scanscherm in beide zwart-witmodi | De code wordt herkend en alles op het scanscherm is leesbaar | |

## Deel 3: Nederlands, Frans en Engels

Een keuze in de app gaat altijd voor op de taal van je gsm. Wis voor test 69 dus telkens eerst de app-gegevens (Android: app-info, Opslag).

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 69 | **Preview-build.** Zet je gsm in het Frans, wis de app-gegevens en open de app. Herhaal met Nederlands, Engels en Duits | De app start in de taal van je gsm, en bij Duits in het Engels. Er flitst nooit eerst een andere taal | |
| 70 | **Preview-build.** Gsm in het Nederlands. Kies Engels in de app, veeg ze weg en open ze opnieuw. Log daarna uit | Meteen Engels, zonder flits, en ook op login | |
| 71 | Vul registreren half in, zet het vinkje aan en wissel op dat scherm van taal | Alle tekst wisselt meteen. De velden en het vinkje blijven staan | |
| 72 | Wissel in Instellingen van taal en druk op de Android-terugknop. Doe daarna hetzelfde met de pijl | Je komt op Profiel, in de nieuwe taal, en de tabbalk ook | Deels ok, 29 december 2026: van taal wisselen getest door Loïc. Niet elke stap hiernaast is genoteerd |
| 73 | App in het Frans, gsm in het Nederlands. Trek in de app-info de toestemming voor camera en locatie in. Maak een foto, voeg je locatie toe en scan een QR-code. Weiger telkens, en weiger daarna nog eens | Het venster van Android zelf is Nederlands, dat hoort zo. De uitleg van de app is Frans, met een knop "Ouvrir les paramètres". Herhaal kort in het Engels | |
| 74 | Zet vliegtuigmodus aan in het Frans en in het Engels, en probeer een rating te posten | De offline melding en de foutmelding staan in de gekozen taal | |
| 75 | Tik in het Frans op Profil op "Supprimer le compte" en typ VERWIJDER, en daarna SUPPRIMER. **Tik niet op de knop**, maar annuleer. In het Engels is het DELETE | De knop gaat alleen aan bij het woord dat op het scherm staat | |
| 76 | Zet TalkBack aan en ga in het Frans en in het Engels door login, de tabbalk, een rating met sterren en Instellingen | Elke knop heeft een naam in de gekozen taal, zonder Nederlands. Na een keuze op login blijf je bij de taalknop. Noteer of de stem de tekst verstaanbaar uitspreekt: TalkBack kan de stem van je gsm-taal gebruiken | |
| 77 | Zet de letters van je gsm op de grootste stand en de app in het Frans. Bekijk login en registreren (het vakje "J'accepte la déclaration de confidentialité"), de tabbalk ("Noter une bière"), Groupes, Paramètres, de fout over de locatie, "Supprimer le compte" en de privacyverklaring | Geen afgekapte of overlappende tekst, en elke knop is bereikbaar | |
| 78 | Bekijk in het Frans en Engels de datums bij je groep, de tijd in de feed en een score met een komma | Frans: "23 déc. 2026" en 4,5. Engels: "23 Dec 2026" en 4.5. Geen Nederlandse maanden | |

## Deel 4: profielfoto en groepsbanner

Vooraf:

- [ ] Voer eerst `supabase/migrations/008_group_banner.sql` uit in de SQL Editor van Supabase. Zonder 008 mislukken test 86, 89 en 95.
- [ ] Je hebt drie accounts nodig: **maker**, **lid** en **buitenstaander**. Neem voor de maker een **nieuw wegwerpaccount**, want test 95 verwijdert het. Gebruik nooit het demo-account.
- [ ] De maker test op je gsm. Het lid en de buitenstaander mogen in een browser, elk in een eigen privévenster.
- [ ] De maker maakt een groep en het lid wordt lid met de code. De buitenstaander deelt geen enkele groep met hen.

### Maker

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 79 | Tik op Profiel op "Foto toevoegen" en maak een foto met de camera | De ronde foto staat er meteen, met "Je profielfoto is bewaard." Ze staat ook op Home en bij de leden van je groep | |
| 80 | Weiger de camera, en weiger daarna nog eens. Open daarna de galerij en ga terug zonder te kiezen | Uitleg, en na de tweede keer een knop naar de instellingen. Annuleren verandert niets | |
| 81 | Vervang de foto, veeg de app weg en open ze opnieuw | De nieuwe foto staat er, niet de oude | |
| 82 | Open je groep en tik op "Banner toevoegen" | De banner staat op het groepsdetail en in de lijst op Groepen, in kleur | |
| 83 | Vervang de banner en ga meteen terug naar Groepen | Na het laden zie je de nieuwe banner | |
| 84 | Zet vliegtuigmodus aan en vervang je foto en de banner | Telkens een melding, en de oude foto blijft staan | |
| 85 | Zet een traag of wegvallend netwerk op: deel wifi van een ander toestel en zet daar het internet uit. Kies een banner, ga terug en open Profiel. Wijzig daar je foto | Na hoogstens enkele minuten een melding. Geen enkele knop blijft voor altijd uit | |

### Lid

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 86 | Open Groepen en de groep | De banner en de profielfoto van de maker, maar geen knop om de banner te wijzigen | |
| 87 | Laat de maker een rating delen en open Home | De ronde foto van de maker staat in de feed. Wie geen foto heeft, toont de eerste letter van zijn naam | |

### Buitenstaander

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 88 | Kopieer als lid in de browser het adres van de groep en open het als buitenstaander | "Groep niet gevonden", zonder banner of leden | |
| 89 | Word lid met de code. Kijk naar de banner. Laat de maker de banner daarna nog eens vervangen | Je ziet de banner pas als je lid bent, en ook de nieuwe | |

### Weergave, talen en TalkBack

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 90 | Bekijk Profiel, Home, Groepen en de groep in Zwart op wit en Wit op zwart | De foto's blijven in kleur, al de rest is zwart en wit | |
| 91 | Open beide fotokaarten in het Frans en het Engels, met de letters op de grootste stand | Geen Nederlands en geen afgekapte tekst | |
| 92 | Zet TalkBack aan en ga door beide fotokaarten | Elke knop heeft een naam. "Bezig met bewaren" en de meldingen worden voorgelezen | |

### Verwijderen en overdragen

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 93 | Verwijder als maker de banner en voeg daarna een nieuwe toe | Eerst het groepsicoon, ook bij het lid, daarna de nieuwe banner | |
| 94 | Verwijder als maker je profielfoto | Overal je eerste letter, ook bij het lid | |
| 95 | **Definitief, alleen met het wegwerpaccount.** De groep heeft een banner. Verwijder als maker je account. Open daarna de groep als lid | De groep bestaat nog, zonder banner. Het langste lid is nu de maker en kan zelf een banner toevoegen | |

## Feedback van testers

Vooraf:

- [ ] Installeer een **nieuwe build** van deze versie.
- [ ] Voer `008_group_banner.sql` en daarna `009_likes.sql` uit in de SQL Editor van Supabase. Zonder 009 zijn er geen hartjes en kan je test 101 tot 103 niet doen.
- [ ] Je hebt **twee accounts** in dezelfde groep nodig. Het tweede mag in een browser. Maak voor test 104 een nieuw account.

### Lijsten en terugknop

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 96 | Open een rating vanaf Home, vanuit een groep en vanaf Ratings. Druk telkens op de Android-terugknop | Je komt terug waar je was, en de lijst staat er nog | |
| 97 | Tik op de hotspot, open daar een rating en druk twee keer op de Android-terugknop | Eerst het café, dan Home | |
| 98 | Tik op een topper, open een rating en druk drie keer op de Android-terugknop | Eerst de topper, dan Home, en dan sluit de app. Je zit nooit vast in een lus | |
| 99 | Veeg met je vinger door de toppers | Ze schuiven door tot de laatste | |
| 100 | Post een rating met een foto en een lange review | Home opent met "Rating opgeslagen!". De review is ingeklapt en "Meer tonen" werkt. Op Bier raten is het formulier leeg | Deels ok, 29 december 2026: een foto maken en een rating posten getest door Loïc. Niet elke stap hiernaast is genoteerd |

### Groepsscherm

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 109 | Open een groep en tik op "Toevoegen". Scan de QR-code met een andere gsm | De code en de QR-code klappen open, en de code wordt herkend | Deels ok, 29 december 2026: een QR-code scannen getest door Loïc. Niet elke stap hiernaast is genoteerd |
| 110 | Tik op het aantal leden en druk op de Android-terugknop. Doe het ook met TalkBack | De leden staan in een pop-up. De terugknop sluit alleen de pop-up. TalkBack leest niet wat erachter staat | |
| 111 | Tik als maker op het potlood in de banner | De keuzes voor de banner openen. Een ander lid ziet geen potlood | |

### Home en lange lijsten

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 112 | Kies op Home Dag, Week, Maand, Jaar en Altijd | De feed toont alleen ratings uit die periode | |
| 113 | Scrol naar beneden op Home, in een groep en bij Ratings, en tik op de pijl naar boven | De lijst schuift naar boven en de pijl verdwijnt | |

### Likes, met twee accounts en na 009

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 101 | Geef met account A een rating van B een like. Ververs Home bij B en tik op het aantal | Het hartje is vol bij A. B ziet 1 like en de naam van A | |
| 102 | Tik bij A een paar keer snel op het hartje, en haal de like daarna weg. Ververs bij B | Nooit meer dan één like van A, en op het einde 0 | |
| 103 | Zet vliegtuigmodus aan en tik op een hartje | Het hartje springt terug met een melding, na hoogstens ongeveer 15 seconden | |

### Uitleg en instellingen

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 104 | Log in met een nieuw account en druk op de Android-terugknop. Sluit de app en open ze opnieuw | Eerst de uitleg, dan Home. De uitleg komt niet terug | |
| 105 | Open de uitleg via Instellingen en druk op de Android-terugknop | Je komt op Instellingen | |
| 106 | Tik op Instellingen op "Wijzig gebruikersnaam", en later op de knop voor je foto | Profiel opent met de juiste kaart al open. De terugknop werkt | |

### TalkBack en grote letters

| # | Doe dit | Je moet dit zien | Resultaat |
| --- | --- | --- | --- |
| 107 | Zet TalkBack aan en ga door een kaart in de feed, een topper, het hartje, het aantal likes en de uitleg | Een kaart noemt naam, bier, score en café. Bij het hartje hoor je of je een like geeft of weghaalt | |
| 108 | Zet de letters van je gsm op de grootste stand. Bekijk Home, een rating, een café, een topper en de uitleg | Geen afgekapte tekst, en elke knop is bereikbaar. "Meer tonen" staat er alleen bij lange reviews | |

## Gaat er iets mis?

Noteer het nummer, wat je deed en wat je zag, en maak een schermafbeelding. Gebruik daarna `docs/taken/gsm-probleem.md`.

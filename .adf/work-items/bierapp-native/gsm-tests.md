# Zelf testen op je gsm: taak 1 en 2

Vul bij elke test **ok** of **fout** in, met kort wat je zag. Geef je antwoorden daarna aan de rol `adf-testing`, die verwerkt ze in `test-results.md`.

## Vooraf

- [ ] De app staat op je gsm en je hebt een testaccount.
- [ ] Development build: start `npx expo start --dev-client`. Zit je op eduroam, gebruik dan je hotspot of `--tunnel`.
- [ ] Voor test 3 en 10 heb je de preview-build nodig: `eas build -p android --profile preview`. Een development build haalt de code van je computer en start dus niet in vliegtuigmodus.

Toestel en Android-versie: ....................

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
| 7b | Open een groep via de hotspot op Home en gebruik de Android-terugknop | Je komt op Groepen, niet op Home | |
| 11 | Scroll op Home en Mijn ratings helemaal naar onder | Niets schuift onder de statusbalk en de laatste kaart is volledig zichtbaar | |
| 12 | Zet Android op navigatie met gebaren en daarna op drie knoppen. Bekijk telkens Home en login | De tabbalk en de onderste knoppen op login blijven vrij | |

## Gaat er iets mis?

Noteer het nummer, wat je deed en wat je zag, en maak een schermafbeelding. Gebruik daarna `docs/taken/gsm-probleem.md`.

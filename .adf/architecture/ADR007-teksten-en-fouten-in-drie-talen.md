# ADR007: teksten en fouten in drie talen

- **Status:** gebouwd op 28 december 2026 (Story_015). **Achteraf genoteerd op 29 december 2026**, op basis van de code, `stories.md` en `development-summary.md`. Niet apart goedgekeurd
- **Beslist door Loïc:** de app komt in drie talen (B4 in `stories.md`)
- **Voor:** E3, BR-54 tot BR-59

## Context

De architectuur van 22 december ging uit van foutmeldingen in het Nederlands, gemaakt in de services. Met drie talen kan dat niet meer: een melding die al op het scherm staat, moet mee van taal wisselen.

## Beslissing

- Alle teksten staan in `src/i18n/nl.json`, `fr.json` en `en.json`, met `i18next` en `react-i18next`.
- Een service gooit een `AppError` met een vertaalsleutel, geen zin. Het scherm bewaart die sleutel en vertaalt ze bij het tonen.
- De keuze staat op het toestel, niet bij het account (B6, keuze van de story-writer). Zonder keuze geldt de taal van het toestel (`expo-localization`), en anders Engels.

## Regels

- Een ontbrekende of foute sleutel is een typefout. Een nieuwe tekst komt dus in de drie bestanden.
- Een component gebruikt `t` uit `useLanguage`. `translate` is voor code buiten React.
- Een onverwachte fout krijgt met `toMessage` de algemene tekst van het scherm. Een Engelse fout van een pakket komt zo niet op het scherm.
- Kies enkelvoud of meervoud met `countKey`. Het meervoud van i18next steunt op `Intl.PluralRules`, en dat bestaat niet op Android (Hermes).
- Namen van bieren, cafés, groepen en gebruikers, en reviews, worden niet vertaald.

## Alternatieven

Bij de bouw is geen vergelijking met andere pakketten genoteerd. Dit zijn wel de gevolgen van twee andere manieren:

| Optie | Nadeel |
| --- | --- |
| De service geeft een vertaalde zin | De melding blijft in de oude taal staan als de gebruiker wisselt |
| De taal bewaren bij het account | Het loginscherm kent de keuze dan nog niet |

## Gevolgen

- Dit gaat voor op "alle teksten in het Nederlands" in `CLAUDE.md` (B4).
- `expo-localization` is native en vraagt een nieuwe Android-build.
- Wie hetzelfde toestel gebruikt, krijgt dezelfde taal.
- Technische fouten die de gebruiker niet hoort te zien, zoals een ontbrekende `.env`, blijven een gewone `Error`.

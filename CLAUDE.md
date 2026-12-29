# Bierapp

Schoolproject (UCLL Mobile Applications) voor studenten die met vrienden op café gaan. Ze raten speciaalbieren en zien in hun vriendengroepen wat anderen lekker vonden en waar.
De PWA en de native app (opdracht 1 en 2) gebruiken dezelfde code. `main` staat live op Vercel, het werk aan de native app gebeurt op de branch `opdracht-2-native`.

## Stack

Expo SDK 52, expo-router, TypeScript (strict), Zustand, Supabase, Cypress (E2E), Storybook.

## Mappen

- `app/`: schermen en navigatie, `app/(app)/` is het deel na het inloggen
- `src/components/primitives/`: basiscomponenten, met Storybook-stories
- `src/components/`: herbruikbare componenten, opgebouwd uit de primitives
- `src/services/`: alle API-calls naar Supabase
- `src/state/`, `src/hooks/`, `src/types/`, `src/utils/`, `src/theme/`: stores, hooks, types, hulpfuncties, kleuren en fonts
- `supabase/migrations/`: databasewijzigingen
- `cypress/`: E2E-tests
- `docs/`: persoonlijk en niet in git: `stappenplan.md`, `wireframes/` en `taken/`

## Schoolregels (verplicht)

- Wijzig de bestaande mappenstructuur niet. Mappen toevoegen mag.
- Bouw de UI op met de componenten uit `src/components/primitives`.
- Alles is getypt: geen `null`, geen `never`, en geen `as` zonder commentaar met de reden.
- API-calls staan alleen in `src/services`, nooit in schermen of componenten.

## Design

- Kleuren en fonts komen alleen uit `src/theme/colors.ts`.
- Knoppen zijn minstens 48 hoog.
- Alles wat klikbaar is, heeft een `accessibilityLabel` en `accessibilityRole`.
- Alle teksten in de app zijn er in het Nederlands, Frans en Engels, via `src/i18n` (Story_015).

## Werkafspraken

- Installeer Expo- en React Native-pakketten alleen met `npx expo install <pakket>`.
- Een databasewijziging is een nieuw bestand in `supabase/migrations`. Pas `001_init.sql` nooit aan. Loïc voert de SQL zelf uit in Supabase.
- Open `.env` en `cypress.env.json` nooit.
- Push nooit zonder dat Loïc het vraagt. Werk nooit rechtstreeks op `main`, want die staat live op Vercel.
- Typecheck: `npx tsc --noEmit`. Bekende fouten: `*.stories.tsx` vindt de types van `@storybook/react` niet (TS2307). Andere fouten zijn nieuw.

## Taken

Zegt Loïc "voer taak 3 uit", lees dan `docs/taken/taak-3.md`, doe alleen die taak en stop. Wijzig, verplaats of commit `docs/taken` niet.

## ADF (Augmented Delivery Framework)

- Eén rol per chat: `claude --agent <naam>`. Het work item is `bierapp-native`.
- Bij een conflict gaan de schoolregels hierboven voor op een ADF-agent.
- We gebruiken geen Jira of Confluence. De Atlassian-koppeling en `.vscode/mcp.json` zijn bewust overgeslagen. Invoer gebeurt manueel, dat laat het framework toe.
- De rollen staan in `.github/agents/`, de startbestanden voor Claude Code in `.claude/agents/`, de skills in `.github/skills/` en `.claude/skills/`.

Volgorde van de rollen, met hun uitvoer. `WI` is `.adf/work-items/bierapp-native`:

| # | Rol | Schrijft |
| --- | --- | --- |
| 1 | `adf-context` | `.adf/project-context.md` |
| 2 | `adf-analysis` | `WI/analysis.md` |
| 3 | `adf-architecture` | `.adf/architecture/` (architecture.md, ADR's, diagrammen) |
| 4 | `adf-story-writer` | `WI/stories.md` en `WI/story-execution-tracker.md` |
| 5 | `adf-designer` | `WI/design.md` |
| 6 | `adf-development` | code, tests en `WI/development-summary.md` |
| 7 | `adf-code-reviewer` | `WI/code-review.md` |
| 8 | `adf-testing` | `WI/test-results.md` |
| 9 | `adf-documenter` | `WI/documentation.md` |

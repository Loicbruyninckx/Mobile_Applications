# ADR005: account verwijderen via de Storage API en een databasefunctie

- **Status:** gekozen door Loïc, 22 december 2026
- **Voor:** R8, BR-30 tot BR-35, AF-14

## Context

- De app mag met de anon key geen login verwijderen.
- `groups.created_by` staat op `on delete cascade`: verdwijnt de maker, dan verdwijnt de groep voor iedereen.
- Foto's verwijderen met SQL verwijdert alleen de gegevens over het bestand, niet het bestand zelf.

## Beslissing

De app doet dit in een vaste volgorde:

1. **Foto's** verwijderen via de Storage API.
2. **Account** verwijderen met de databasefunctie `delete_own_account()` uit `004_delete_account.sql`, vervangen door `005_delete_account_lock.sql`.
3. **Sessie** op het toestel wissen.

Mislukt een stap, dan stopt de app en toont ze een fout. Opnieuw proberen is altijd veilig.

## Regels

**Foto's**

- Haal de eigen map op tot ze leeg is. De Storage API geeft standaard 100 bestanden per keer en verwijdert er hoogstens 1000.
- Vraag telkens de eerste bladzijde opnieuw op. Met een offset sla je bestanden over, want de lijst wordt korter.
- Controleer of er echt iets verwijderd is. Zonder rechten kan de API een lege lijst geven zonder fout. Stop dan met een fout, anders blijft de app in een lus.

**Databasefunctie**

- Geen parameters: ze werkt alleen voor `auth.uid()` en geeft een fout als niemand ingelogd is.
- Draag eerst elke groep met andere leden over aan het lid met de oudste `joined_at`. Bij gelijke datum beslist `user_id`.
- Verwijder daarna de rij in `auth.users`. Profiel, ratings, lidmaatschappen en groepen zonder andere leden volgen via cascade.
- `security definer`, `set search_path = ''`, en alleen uitvoerbaar door `authenticated`.
- Alles gebeurt in één transactie: het lukt volledig of er verandert niets.
- Verwijderingen wachten op elkaar (005). Anders verdwijnt een groep als de maker en zijn opvolger tegelijk hun account verwijderen (review N26).

**Sessie**

- Wis de opslag ook als uitloggen bij Supabase een fout geeft. Het account bestaat dan niet meer.

## Alternatieven

| Optie | Waarom niet |
| --- | --- |
| Edge Function met service role key | Extra onderdeel om te bouwen en te beveiligen |
| Alleen het profiel verwijderen | De login en het e-mailadres blijven bestaan |
| `created_by` op `set null` | Dan heeft een groep geen maker, in strijd met BR-33 |
| Eerst het account, dan de foto's | Zonder login mag de app de foto's niet meer verwijderen |

## Gevolgen

- **Lukt stap 1 maar mislukt stap 2, dan zijn de foto's weg en bestaat het account nog.** De ratings tonen dan geen foto. De gebruiker kan opnieuw proberen.
- Verwijderen is definitief. Test alleen met een wegwerpaccount.
- **Aanvaard door Loïc op 23 december 2026 (review N27):** wordt er tijdens het verwijderen nog een foto geüpload, dan kan die in Storage achterblijven. Niemand ziet ze nog, en alleen de beheerder kan ze verwijderen.

## Aanvulling op 29 december 2026

- De volgorde staat in `accountService.ts`.
- Stap 1 verwijdert ook de profielfoto en de banners, want die staan in dezelfde map (ADR006). De app wacht eerst op een fotowijziging die nog bezig is, en elke aanvraag heeft een tijdslimiet. N27 geldt dus nog voor een foto bij een rating.
- Krijgt een groep een nieuwe maker, dan maakt een trigger uit 008 de banner leeg.
- Likes verdwijnen mee via cascade (`009_likes.sql`). De functie uit 005 is daarvoor niet gewijzigd.
- 005 is in Supabase uitgevoerd door Loïc op 29 december 2026.

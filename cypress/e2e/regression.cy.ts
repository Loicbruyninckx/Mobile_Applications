import { FAKE_GROUPS, selectRatings, stubBackend } from '../support/fakeBackend';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const HOUR = 60 * 60 * 1000;
const CREATED_AT = '2026-01-01T12:00:00Z';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

function open(path = '/login') {
  cy.viewport(360, 740);
  cy.visit(path);
  cy.waitForHydration();
}

function openApp() {
  open();
  get('email-input').type('test@voorbeeld.be');
  get('password-input').type('wachtwoord');
  get('login-button').click();
  get('home-screen').should('be.visible');
}

interface FakeRating {
  id: string;
  beer: string;
  score: number;
  hoursAgo: number;
  userId?: string;
  cafe?: string;
  review?: string;
  groupId?: string;
}

function toRow({ id, beer, score, hoursAgo, userId = USER_ID, cafe, review, groupId = 'groep-a' }: FakeRating) {
  const username = userId === USER_ID ? 'test' : 'Vriend';
  return {
    id,
    user_id: userId,
    beer_id: beer,
    cafe_id: cafe,
    score,
    review,
    created_at: new Date(Date.now() - hoursAgo * HOUR).toISOString(),
    beer: { id: beer, name: beer, style: 'Tripel', created_at: CREATED_AT },
    cafe: cafe !== undefined ? { id: cafe, name: cafe, city: 'Leuven', created_at: CREATED_AT } : undefined,
    author: { username },
    rating_shares: [{ group_id: groupId }],
  };
}

/** Antwoordt zoals de database (Story_022), maar niet per auteur: deze ratings tellen ook mee voor "Jouw week" en Mijn ratings. */
const stubRatings = (ratings: FakeRating[]) =>
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => req.reply(selectRatings(ratings.map(toRow), { ...req.query, user_id: undefined })));

/** Functies van de PWA die nog geen test hadden, met een nagebootste Supabase (BR-39). */
describe('Registreren en inloggen', () => {
  beforeEach(stubBackend);

  it('lege velden geven een melding, zonder aanvraag', () => {
    cy.intercept('POST', '**/auth/v1/**').as('auth');
    open();
    get('login-button').click();
    get('login-error').should('have.text', 'Vul alle velden in.');
    get('switch-mode-button').click();
    get('login-error').should('not.exist');
    get('register-button').click();
    get('login-error').should('have.text', 'Vul alle velden in.');
    cy.get('@auth.all').should('have.length', 0);
  });

  it('registreren stuurt de naam zonder spaties mee en opent Home', () => {
    const user = { id: USER_ID, aud: 'authenticated', email: 'nieuw@voorbeeld.be', user_metadata: { username: 'test' } };
    cy.intercept('POST', '**/auth/v1/signup*', {
      body: { access_token: 'nep.nep.nep', token_type: 'bearer', expires_in: 3600, refresh_token: 'nep', user },
    }).as('signup');
    open('/login?mode=register');
    get('username-input').type('  test  ');
    get('email-input').type(' nieuw@voorbeeld.be ');
    get('password-input').type('geheim123');
    get('consent-checkbox').click();
    get('register-button').click();
    cy.wait('@signup').its('request.body').should('deep.include', { email: 'nieuw@voorbeeld.be', data: { username: 'test' } });
    get('home-greeting').should('have.text', 'Hey test');
  });

  [
    { code: 'user_already_exists', message: 'Er bestaat al een account met dit e-mailadres.' },
    { code: 'weak_password', message: 'Kies een sterker wachtwoord (minstens 6 tekens).' },
  ].forEach(({ code, message }) => {
    it(`registreren toont een Nederlandse fout bij ${code}`, () => {
      cy.intercept('POST', '**/auth/v1/signup*', { statusCode: 422, body: { error_code: code, msg: 'x' } });
      open('/login?mode=register');
      get('username-input').type('test');
      get('email-input').type('nieuw@voorbeeld.be');
      get('password-input').type('geheim123');
      get('consent-checkbox').click();
      get('register-button').click();
      get('login-error').should('have.text', message);
      get('email-input').should('have.value', 'nieuw@voorbeeld.be');
    });
  });

  [
    { situation: 'de naam bezet is', reply: { body: true }, message: 'Deze gebruikersnaam is al in gebruik.' },
    { situation: 'de naam vrij is', reply: { body: false }, message: 'Registreren is mislukt. Probeer opnieuw.' },
    { situation: 'de controle mislukt', reply: { statusCode: 404, body: { code: 'PGRST202', message: 'x' } }, message: 'Registreren is mislukt. Probeer opnieuw.' },
    { situation: 'de controle geen internet heeft', reply: { forceNetworkError: true }, message: 'Registreren is mislukt. Probeer opnieuw.' },
  ].forEach(({ situation, reply, message }) => {
    it(`een serverfout bij registreren toont de juiste melding als ${situation}`, () => {
      // Zo antwoordt Supabase Auth als de database een nieuw account weigert.
      cy.intercept('POST', '**/auth/v1/signup*', {
        statusCode: 500,
        body: { code: 'unexpected_failure', message: 'Database error saving new user' },
      });
      cy.intercept('POST', '**/rest/v1/rpc/is_username_taken*', reply).as('check');
      open('/login?mode=register');
      get('username-input').type(' Test ');
      get('email-input').type('nieuw@voorbeeld.be');
      get('password-input').type('geheim123');
      get('consent-checkbox').click();
      get('register-button').click();
      cy.wait('@check').its('request.body').should('deep.equal', { candidate: 'Test' });
      get('login-error').should('have.text', message);
      get('username-input').should('have.value', ' Test ');
    });
  });
});

describe('Bier en café toevoegen', () => {
  beforeEach(() => {
    stubBackend();
    cy.intercept('POST', '**/rest/v1/rating_shares*', { statusCode: 201, body: [] });
    cy.intercept('POST', '**/rest/v1/ratings*', { statusCode: 201, body: { id: 'nieuw', score: 5 } }).as('save');
    cy.intercept('POST', '**/rest/v1/beers*', (req) => req.reply({ statusCode: 201, body: { ...req.body, id: 'nieuw-bier' } })).as('beer');
    cy.intercept('POST', '**/rest/v1/cafes*', (req) => req.reply({ statusCode: 201, body: { ...req.body, id: 'nieuw-cafe' } })).as('cafe');
    openApp();
    get('tab-toevoegen').click();
  });

  it('Story_029: een sterretje staat alleen bij wat verplicht is, en nergens staat nog "(optioneel)"', () => {
    cy.contains('Velden met * zijn verplicht.').should('exist');
    [/^Welk bier\? \*$/, /^Jouw score \*$/, /^Foto$/].forEach((label) => cy.contains(label).should('exist'));
    get('review-input').should('have.attr', 'placeholder', 'Hoe smaakt hij?');
    get('beer-search').type('Onbekend');
    get('beer-add').click();
    [/^Naam \*$/, /^Brouwerij$/, /^Stijl$/].forEach((label) => cy.contains(label).should('exist'));
    cy.contains('optioneel').should('not.exist');
  });

  it('een nieuw bier en een nieuw café worden pas bij het posten bewaard, en hangen aan de rating', () => {
    get('beer-search').type('Nieuwbier');
    get('beer-add').click();
    get('new-beer-name').should('have.value', 'Nieuwbier');
    get('new-beer-abv').type('abc');
    get('new-beer-confirm').click();
    cy.contains('Alcohol % moet een getal tussen 0 en 100 zijn.').scrollIntoView().should('be.visible');
    get('new-beer-abv').clear().type('9,5');
    get('new-beer-confirm').click();
    get('beer-selected').should('contain.text', 'Nieuwbier').and('contain.text', '9,5%');
    get('star-5').click();

    get('cafe-search').type('Nieuwcafe');
    get('cafe-add').click();
    get('new-cafe-confirm').click();
    cy.contains('Vul de naam en de stad van het café in.').scrollIntoView().should('be.visible');
    get('new-cafe-city').type('Leuven');
    get('new-cafe-confirm').click();
    cy.get('@beer.all').should('have.length', 0);
    cy.get('@cafe.all').should('have.length', 0);

    get('save-rating-button').click();
    get('rating-toast').should('contain.text', 'opgeslagen');
    cy.wait('@beer').its('request.body').should('deep.equal', { name: 'Nieuwbier', abv: 9.5 });
    cy.wait('@cafe').its('request.body').should('deep.equal', { name: 'Nieuwcafe', city: 'Leuven' });
    cy.wait('@save').its('request.body').should('include', { beer_id: 'nieuw-bier', cafe_id: 'nieuw-cafe', score: 5 });
  });

  it('een ingevuld maar niet bevestigd café houdt het posten tegen, en gaat daarna mee of niet (punt 16)', () => {
    // Na het posten staat Home open (Story_019), dus elke ronde begint op Toevoegen.
    const fillForm = () => {
      get('tab-toevoegen').click();
      get('beer-search').type('Nieuwbier');
      get('beer-add').click();
      get('new-beer-confirm').click();
      get('star-5').click();
      get('cafe-search').type('Nieuwcafe');
      get('cafe-add').click();
      get('new-cafe-city').type('Leuven');
      get('save-rating-button').click();
      get('rating-error').should('contain.text', 'Je nieuwe café is nog niet toegevoegd.');
      get('new-cafe-name').should('have.value', 'Nieuwcafe');
      get('new-cafe-city').should('have.value', 'Leuven');
      get('beer-selected').should('contain.text', 'Nieuwbier');
    };

    fillForm();
    cy.get('@beer.all').should('have.length', 0);
    cy.get('@save.all').should('have.length', 0);
    get('new-cafe-confirm').click();
    get('save-rating-button').click();
    cy.wait('@save').its('request.body').should('include', { cafe_id: 'nieuw-cafe' });
    get('rating-toast').should('contain.text', 'opgeslagen');
    get('rating-error').should('not.exist');

    // Annuleren mag ook: dan post je bewust zonder café.
    fillForm();
    cy.contains('Annuleren').click();
    get('cafe-search').should('have.value', '');
    get('save-rating-button').click();
    cy.wait('@save').its('request.body').should('not.have.property', 'cafe_id');
    cy.get('@cafe.all').should('have.length', 1);
  });

  it('een getypt café zonder keuze houdt het posten tegen, tot je kiest of het veld leegmaakt (review N33)', () => {
    cy.intercept('GET', '**/rest/v1/beers*', { body: [{ id: 'bier', name: 'Testbier', created_at: CREATED_AT }] });
    cy.intercept('GET', '**/rest/v1/cafes*', { body: [{ id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED_AT }] });
    // Na het posten staat Home open (Story_019), dus elke ronde begint op Toevoegen.
    const fillForm = (cafe: string) => {
      get('tab-toevoegen').click();
      get('beer-search').type('Testbier');
      get('beer-result').first().click();
      get('star-4').click();
      get('cafe-search').type(cafe);
    };
    const postIsBlocked = () => {
      get('save-rating-button').click();
      get('rating-error').should('contain.text', 'Je hebt nog geen café gekozen.');
    };

    // Kiezen uit de lijst: het café gaat mee.
    fillForm('De Kroeg');
    postIsBlocked();
    get('cafe-search').should('have.value', 'De Kroeg');
    get('beer-selected').should('contain.text', 'Testbier');
    cy.get('@save.all').should('have.length', 0);
    get('cafe-result').first().click();
    get('save-rating-button').click();
    cy.wait('@save').its('request.body').should('include', { cafe_id: 'kroeg' });
    get('rating-toast').should('contain.text', 'opgeslagen');

    // "Wijzig" laat de tekst staan, dus dan is er opnieuw geen café gekozen. Het veld leegmaken is bewust zonder café posten.
    fillForm('De Kroeg');
    get('cafe-result').first().click();
    get('cafe-selected').click();
    postIsBlocked();
    cy.get('@save.all').should('have.length', 1);
    get('cafe-search').clear();
    get('save-rating-button').click();
    cy.wait('@save').its('request.body').should('not.have.property', 'cafe_id');
    get('rating-toast').should('contain.text', 'opgeslagen');

    // Alleen spaties is geen café.
    fillForm('   ');
    get('save-rating-button').click();
    cy.wait('@save').its('request.body').should('not.have.property', 'cafe_id');
  });

  it('de melding over het café verdwijnt zodra ze niet meer klopt, en een andere melding blijft staan (review N36)', () => {
    cy.intercept('GET', '**/rest/v1/beers*', { body: [{ id: 'bier', name: 'Testbier', created_at: CREATED_AT }] });
    cy.intercept('GET', '**/rest/v1/cafes*', { body: [{ id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED_AT }] });
    const postShows = (message: string) => {
      get('save-rating-button').click();
      get('rating-error').should('contain.text', message);
    };
    const NOT_CHOSEN = 'Je hebt nog geen café gekozen.';
    const NOT_CONFIRMED = 'Je nieuwe café is nog niet toegevoegd.';

    // Een melding over iets anders blijft staan.
    get('cafe-search').type('De Kroeg');
    postShows('Kies eerst een bier.');
    get('cafe-result').first().click();
    get('rating-error').should('contain.text', 'Kies eerst een bier.');
    get('cafe-selected').click();
    get('beer-search').type('Testbier');
    get('beer-result').first().click();
    get('star-4').click();

    // Een café kiezen, en het zoekveld leegmaken.
    postShows(NOT_CHOSEN);
    get('cafe-result').first().click();
    get('rating-error').should('not.exist');
    get('cafe-selected').click();
    postShows(NOT_CHOSEN);
    get('cafe-search').type('en');
    get('rating-error').should('contain.text', NOT_CHOSEN);
    get('cafe-search').clear();
    get('rating-error').should('not.exist');

    // Het formulier openen, annuleren en bevestigen.
    get('cafe-search').type('Nieuwcafe');
    postShows(NOT_CHOSEN);
    get('cafe-add').click();
    get('rating-error').should('not.exist');
    postShows(NOT_CONFIRMED);
    cy.contains('Annuleren').click();
    get('rating-error').should('not.exist');
    get('cafe-search').type('Nieuwcafe');
    get('cafe-add').click();
    postShows(NOT_CONFIRMED);
    // Zonder stad is het café nog niet gekozen, dus de melding klopt nog.
    get('new-cafe-confirm').click();
    get('rating-error').should('contain.text', NOT_CONFIRMED);
    get('new-cafe-city').type('Leuven');
    get('new-cafe-confirm').click();
    get('cafe-selected').should('contain.text', 'Nieuwcafe');
    get('rating-error').should('not.exist');
    cy.get('@save.all').should('have.length', 0);
  });

  it('dubbel tikken op "Post rating" bewaart één rating', () => {
    cy.intercept('GET', '**/rest/v1/beers*', { body: [{ id: 'bier', name: 'Testbier', created_at: CREATED_AT }] });
    get('beer-search').type('Testbier');
    get('beer-result').first().click();
    get('star-4').click();
    // Twee aparte tikken, zoals bij een echte gebruiker. `dblclick` stuurt ze samen, nog voor React het scherm bijwerkt.
    get('save-rating-button').then(($button) => {
      $button[0].click();
      setTimeout(() => $button[0].click(), 0);
    });
    get('rating-toast').should('contain.text', 'opgeslagen');
    cy.get('@save.all').should('have.length', 1);
  });
});

describe('Mijn ratings', () => {
  const names = () => cy.get('[data-testid="rating-card-beer-name"]').then(($names) => $names.toArray().map((name) => name.textContent));

  beforeEach(stubBackend);

  it('sorteert op score en op datum, en zoekt in bier, café en review', () => {
    stubRatings([
      { id: '1', beer: 'Alfabier', score: 3, hoursAgo: 1, cafe: 'De Kroeg' },
      { id: '2', beer: 'Betabier', score: 5, hoursAgo: 3, review: 'Heel fruitig' },
      { id: '3', beer: 'Gammabier', score: 5, hoursAgo: 2 },
    ]);
    openApp();
    get('tab-mijn-ratings').click();
    names().should('deep.equal', ['Gammabier', 'Betabier', 'Alfabier']);
    get('ratings-sort-recent').click();
    names().should('deep.equal', ['Alfabier', 'Gammabier', 'Betabier']);
    get('ratings-search').type('KROEG');
    names().should('deep.equal', ['Alfabier']);
    get('ratings-search').clear().type('fruitig');
    names().should('deep.equal', ['Betabier']);
    get('ratings-search').clear().type('bestaatniet');
    cy.contains('Geen resultaten').should('be.visible');
  });

  it('zonder ratings staat er een knop naar Toevoegen', () => {
    stubRatings([]);
    openApp();
    get('tab-mijn-ratings').click();
    get('ratings-empty-add').click();
    get('beer-search').should('be.visible');
  });

  it('na een fout laadt "Opnieuw proberen" de ratings', () => {
    openApp();
    cy.intercept('GET', '**/rest/v1/ratings*', { statusCode: 400, body: { message: 'x' } });
    get('tab-mijn-ratings').click();
    cy.contains('Je ratings konden niet geladen worden.').should('be.visible');
    stubRatings([{ id: '1', beer: 'Alfabier', score: 3, hoursAgo: 1 }]);
    get('ratings-retry').click();
    names().should('deep.equal', ['Alfabier']);
  });
});

describe('Home', () => {
  beforeEach(stubBackend);

  it('berekent de toppers, de hotspot, wie actief is en de week juist', () => {
    stubRatings([
      { id: '1', beer: 'Alfabier', score: 5, hoursAgo: 1, userId: 'vriend', cafe: 'De Kroeg' },
      { id: '2', beer: 'Alfabier', score: 4, hoursAgo: 5, cafe: 'De Kroeg' },
      { id: '3', beer: 'Betabier', score: 5, hoursAgo: 6 },
    ]);
    openApp();
    get('top-beer-1-name').should('have.text', 'Alfabier');
    get('top-beer-1-score').should('contain.text', '4,5');
    get('top-beer-2').should('not.exist');
    get('home-hotspot').should('contain.text', 'De Kroeg').and('contain.text', '2 ratings in Alfa');
    get('active-friend-vriend').should('contain.text', 'Vriend');
    get(`active-friend-${USER_ID}`).should('not.exist');
    get('home-week-ratings').should('have.text', '3');
  });

  it('een periode toont alleen de ratings van die tijd', () => {
    stubRatings([
      { id: '1', beer: 'Alfabier', score: 5, hoursAgo: 1, groupId: 'groep-a' },
      { id: '2', beer: 'Betabier', score: 4, hoursAgo: 48, groupId: 'groep-b' },
    ]);
    openApp();
    get('feed-card').should('have.length', 2);
    get('feed-period-day').click();
    get('feed-card').should('have.length', 1).and('contain.text', 'Alfabier');
    get('feed-period-all').click();
    get('feed-card').should('have.length', 2);
  });

  it('zonder groep leidt Home naar Groepen', () => {
    cy.intercept('GET', '**/rest/v1/groups*', { body: [] });
    openApp();
    get('feed-to-groups').click();
    get('join-code-input').should('be.visible');
  });

  it('na een fout laadt "Opnieuw proberen" Home', () => {
    cy.intercept('GET', '**/rest/v1/groups*', { statusCode: 400, body: { message: 'x' } });
    openApp();
    get('feed-retry').should('be.visible');
    stubBackend();
    get('feed-retry').click();
    get('home-week').should('be.visible');
  });
});

describe('Groepen', () => {
  beforeEach(() => {
    stubBackend();
    openApp();
    get('tab-groepen').click();
  });

  it('een groep maken vraagt een naam, en opent daarna de groep', () => {
    cy.intercept('POST', '**/rest/v1/groups*', (req) =>
      req.reply({ statusCode: 201, body: { ...FAKE_GROUPS[1], invite_code: 'ABC234', created_by: USER_ID, created_at: CREATED_AT } }),
    ).as('create');
    get('new-group-button').click();
    get('create-group-button').click();
    cy.contains('Geef je groep een naam van 1 tot 50 tekens.').should('be.visible');
    get('new-group-name').type('  Beta ');
    get('create-group-button').click();
    cy.wait('@create').its('request.body').should('deep.equal', { name: 'Beta' });
    cy.location('pathname').should('equal', '/groepen/groep-b');
    get('group-invite-button').click();
    get('group-qr').should('exist');
    get('group-members-button').click();
    get(`member-${USER_ID}`).should('contain.text', '(jij)');
  });

  it('een te korte code geeft een melding, zonder aanvraag', () => {
    cy.intercept('POST', '**/rest/v1/rpc/join_group_by_code*').as('join');
    get('join-code-input').type('ab1');
    get('join-code-input').should('have.value', 'AB1');
    get('join-button').click();
    get('join-error').should('contain.text', 'Een code heeft 6 tekens.');
    cy.get('@join.all').should('have.length', 0);
  });

  it('een groep die niet bestaat of niet van jou is, geeft uitleg en een weg terug', () => {
    cy.visit('/groepen/bestaat-niet');
    cy.contains('Groep niet gevonden').should('be.visible');
    cy.contains('Deze groep bestaat niet of je bent er geen lid van.').should('be.visible');
    get('group-back').click();
    get('group-list').should('be.visible');
  });
});

import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { selectRatings, stubBackend } from '../support/fakeBackend';
import { ALFA, BETA, expectGoodButtons, FRIEND_ID, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';
const HOUR = 60 * 60 * 1000;
const WEEK = 7 * 24 * HOUR;
const DUVEL = { id: 'duvel', name: 'Duvel', style: 'Sterk blond', created_at: CREATED };
const ORVAL = { id: 'orval', name: 'Orval', created_at: CREATED };

interface Drink {
  id: string;
  score: number;
  /** Hoelang geleden, in milliseconden. */
  ago: number;
  beer?: typeof DUVEL | typeof ORVAL;
  groupIds?: string[];
  isMine?: boolean;
}

const toRow = ({ id, score, ago, beer = DUVEL, groupIds = [ALFA.id], isMine = false }: Drink) => ({
  id,
  user_id: isMine ? MY_ID : FRIEND_ID,
  beer_id: beer.id,
  score,
  created_at: new Date(Date.now() - ago).toISOString(),
  beer,
  author: { username: isMine ? 'test' : 'Vriend' },
  rating_shares: groupIds.map((group_id) => ({ group_id })),
});

/** De vriend ratete Duvel twee keer. Een vreemde en een te oude rating horen er niet bij. */
const DRINKS: Drink[] = [
  { id: 'd1', score: 5, ago: HOUR, groupIds: [ALFA.id, BETA.id] },
  { id: 'd2', score: 4, ago: 2 * HOUR, isMine: true },
  { id: 'd3', score: 1, ago: 3 * HOUR, groupIds: ['andere-groep'] },
  { id: 'd4', score: 2, ago: 24 * HOUR },
  { id: 'd5', score: 1, ago: WEEK + HOUR },
  { id: 'o1', score: 3, ago: HOUR, beer: ORVAL },
  { id: 'o2', score: 3, ago: 2 * HOUR, beer: ORVAL, isMine: true },
];

/** `beerError` is het antwoord op de vraag naar het bier, in plaats van het bier. */
function stubDrinks(drinks = DRINKS) {
  const backend: { rows: ReturnType<typeof toRow>[]; beerError?: { code: string; message: string }; beerDelay: number } = {
    rows: drinks.map(toRow),
    beerDelay: 0,
  };
  stubBackend();
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => req.reply(selectRatings(backend.rows, req.query)));
  cy.intercept('GET', '**/rest/v1/beers*', (req) => {
    if (backend.beerError !== undefined) req.reply({ statusCode: 400, body: backend.beerError });
    else req.reply({ body: [DUVEL, ORVAL].filter((beer) => req.query.id === `eq.${beer.id}`), delay: backend.beerDelay });
  });
  return backend;
}

const cards = () => get('topbeer-feed').find('[data-testid="feed-card"]');
const expectScores = (scores: string[]) =>
  get('topbeer-feed')
    .find('[data-testid="feed-card-stars"]')
    .should(($stars) => expect($stars.toArray().map((star) => star.textContent?.replace(/[^\d,.]/g, ''))).to.deep.equal(scores));
const openDuvel = () => {
  get('top-beer-1').click();
  cy.location('pathname').should('equal', `/topbier/${DUVEL.id}`);
};

describe('Wie ratete deze topper (Story_024)', () => {
  it('AC1 tot AC3, BR-81, BR-82: het bier met gemiddelde en aantal zoals op de kaart, en per rating wie en welke score', () => {
    stubDrinks();
    openApp();
    // (5 + 4 + 2) / 3 = 3,7. De vreemde en de te oude rating tellen niet.
    get('top-beer-1').should('have.attr', 'role', 'button').and('have.attr', 'aria-label', `Duvel, gemiddeld 3,7 van 5 sterren. Toon wie dit bier ratete, ${DUVEL.style}, ${nl.home.timesRated.replace('{{number}}', '3')}`);
    get('top-beer-1').should('contain.text', nl.home.timesRated.replace('{{number}}', '3'));
    get('top-beer-1-score').invoke('attr', 'aria-label').then((label) => {
      openDuvel();
      get('topbeer-score').should('have.attr', 'aria-label', label);
    });
    get('topbeer-name').should('have.text', 'Duvel').and('have.attr', 'role', 'heading');
    get('topbeer-style').should('have.text', 'Sterk blond');
    get('topbeer-count').should('have.text', '3 ratings');
    get('topbeer-feed').should('contain.text', nl.topBeer.who);
    cards().should('have.length', 3);
    expectScores(['5', '4', '2']);
    cards().eq(0).should('contain.text', 'Vriend').and('contain.text', `${ALFA.name}, ${BETA.name}`);
    cards().eq(1).should('contain.text', nl.common.you);
    cards().eq(2).should('contain.text', 'Vriend');
    get('tab-index').should('have.attr', 'aria-selected', 'true');
    expectGoodButtons(['topbeer-back']);
  });

  it('BR-81: een rating die net uit de week valt terwijl Home openstaat, telt op de kaart en in de lijst', () => {
    stubDrinks([{ id: 'a', score: 5, ago: HOUR }, { id: 'rand', score: 1, ago: WEEK - 15 * 1000 }]);
    openApp();
    get('top-beer-1-score').should('have.attr', 'aria-label', '3 van 5 sterren');
    cy.wait(16 * 1000);
    openDuvel();
    get('topbeer-count').should('have.text', '2 ratings');
    get('topbeer-score').should('have.attr', 'aria-label', '3 van 5 sterren');
  });

  it('AC4: een tik op een rating opent het detail. Terug gaat eerst naar de lijst en dan naar Home', () => {
    stubDrinks();
    openApp();
    openDuvel();
    cards().eq(2).find('[data-testid="feed-card-open"]').click();
    cy.location('pathname').should('equal', '/details/d4');
    get('detail-beer-name').should('have.text', 'Duvel');
    get('detail-back').click();
    cy.location('pathname').should('equal', `/topbier/${DUVEL.id}`);
    cards().should('have.length', 3);

    cards().eq(1).find('[data-testid="feed-card-open"]').click();
    cy.location('pathname').should('equal', '/details/d2');
    get('detail-author').should('contain.text', nl.common.you);
    get('detail-back').click();
    get('topbeer-back').click();
    cy.location('pathname').should('equal', '/');
    get('home-tops').should('be.visible');
  });

  it('een ander bier toont eerst een skelet en nooit het vorige', () => {
    const backend = stubDrinks();
    openApp();
    openDuvel();
    get('topbeer-name').should('have.text', 'Duvel');
    get('topbeer-back').click();
    cy.then(() => {
      backend.beerDelay = 1000;
    });
    get('top-beer-2').click();
    get('topbeer-skeleton').should('be.visible');
    get('topbeer-name').should('not.exist');
    get('topbeer-name').should('have.text', 'Orval');
    get('topbeer-style').should('not.exist');
    expectScores(['3', '3']);
  });

  it('AC3: een link zonder begin, of met een te oud begin, toont de laatste 7 dagen', () => {
    stubDrinks();
    openApp();
    ['', '?since=2020-01-01T00:00:00.000Z', '?since=onzin'].forEach((query) => {
      cy.visit(`/topbier/${DUVEL.id}${query}`);
      get('topbeer-count').should('have.text', '3 ratings');
    });
    cy.waitForHydration();
    get('topbeer-back').click();
    cy.location('pathname').should('equal', '/');
  });

  it('AC5: verdwenen de ratings intussen, dan staat er een uitleg en geen score', () => {
    const backend = stubDrinks();
    openApp();
    get('top-beer-1').should('exist').then(() => {
      backend.rows = [];
    });
    openDuvel();
    get('topbeer-feed').should('contain.text', nl.topBeer.noneText);
    get('topbeer-name').should('have.text', 'Duvel');
    get('topbeer-score').should('not.exist');
    get('topbeer-count').should('not.exist');
  });

  [
    { situation: 'een bier dat niet bestaat', error: undefined },
    { situation: 'een ongeldig id', error: { code: '22P02', message: 'invalid input syntax for type uuid' } },
  ].forEach(({ situation, error }) => {
    it(`AC5: ${situation} geeft "Bier niet gevonden", met een knop naar Home`, () => {
      stubDrinks().beerError = error;
      openApp();
      cy.visit('/topbier/bestaat-niet');
      get('topbeer-missing').should('contain.text', nl.topBeer.notFound).and('contain.text', nl.topBeer.notFoundText);
      cy.waitForHydration();
      get('topbeer-home').click();
      cy.location('pathname').should('equal', '/');
    });
  });

  it('AC5: mislukken alleen de ratings, dan kan je opnieuw proberen, en later blijft staan wat er stond', () => {
    const backend = stubDrinks();
    let isBroken = true;
    cy.intercept('GET', '**/rest/v1/ratings*', (req) => {
      if (isBroken && req.query.beer_id !== undefined) req.reply({ statusCode: 400, body: { message: 'fout' } });
      else req.reply(selectRatings(backend.rows, req.query));
    });
    openApp();
    openDuvel();
    cy.contains(nl.errors.topBeerLoad).should('be.visible');
    cy.then(() => {
      isBroken = false;
    });
    get('topbeer-retry').click();
    cards().should('have.length', 3);
    cy.then(() => {
      isBroken = true;
    });
    get('tab-profiel').click();
    cy.go('back');
    cy.wait(500);
    cards().should('have.length', 3);
    get('topbeer-retry').should('not.exist');
  });

  it('een uitgelogde bezoeker komt op login', () => {
    stubDrinks();
    cy.visit(`/topbier/${DUVEL.id}`);
    cy.location('pathname').should('equal', '/login');
    get('topbeer-name').should('not.exist');
  });

  ([['nl', nl], ['fr', fr], ['en', en]] as const).forEach(([language, texts]) => {
    (['normal', 'white-on-black', 'black-on-white'] as const).forEach((displayMode) => {
      it(`DoD-9: elke staat past op 360 en 320 breed, in ${language} en ${displayMode}`, () => {
        const backend = stubDrinks();
        backend.beerError = { code: '500', message: 'fout' };
        const checkScreen = () => {
          [320, 360].forEach((width) => {
            cy.viewport(width, 740);
            expectTextFitsWidth('topbeer-screen');
          });
          if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        };
        openApp({ language, displayMode });
        get('top-beer-1').should('have.attr', 'aria-label').and('contain', texts.home.topOpen.split('. ')[1]);
        get('top-beer-1').invoke('outerHeight').should('be.gte', 48);
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        openDuvel();
        cy.contains(new RegExp(`^${texts.topBeer.header}$`)).should('be.visible');
        cy.contains(texts.errors.topBeerLoad).should('be.visible');
        expectGoodButtons(['topbeer-back', 'topbeer-retry']);
        checkScreen();

        cy.then(() => {
          backend.beerError = undefined;
        });
        get('topbeer-retry').click();
        get('topbeer-feed').should('contain.text', texts.topBeer.who);
        get('topbeer-screen').should('contain.text', texts.topBeer.period);
        cards().should('have.length', 3);
        checkScreen();

        cy.visit('/topbier/bestaat-niet');
        get('topbeer-missing').should('contain.text', texts.topBeer.notFound).and('contain.text', texts.topBeer.notFoundText);
        expectGoodButtons(['topbeer-home']);
        checkScreen();
      });
    });
  });
});

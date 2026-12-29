import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { selectRatings, stubBackend } from '../support/fakeBackend';
import { ALFA, BETA, expectGoodButtons, FRIEND_ID, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';
const HOUR = 60 * 60 * 1000;
const KROEG = { id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED };
const LONG_REVIEW = 'Fruitig en fris, met een zachte bittere afdronk die lang blijft hangen. '.repeat(6).trim();
const TAVERNE = { id: 'taverne', name: 'De Taverne', city: 'Gent', created_at: CREATED };

interface Visit {
  cafe?: typeof KROEG;
  score?: number;
  hoursAgo: number;
  groupIds?: string[];
  userId?: string;
}

const toRow = ({ cafe = KROEG, score = 4, hoursAgo, groupIds = [ALFA.id], userId = MY_ID }: Visit, index: number) => ({
  id: `r${900 - index}`,
  user_id: userId,
  beer_id: `bier-${index}`,
  cafe_id: cafe.id,
  score,
  created_at: new Date(Date.now() - hoursAgo * HOUR).toISOString(),
  beer: { id: `bier-${index}`, name: `Bier ${index}`, created_at: CREATED },
  cafe,
  author: { username: userId === MY_ID ? 'test' : 'Vriend' },
  rating_shares: groupIds.map((group_id) => ({ group_id })),
});

function stubCafes(visits: Visit[]) {
  const state = { visits };
  stubBackend();
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => req.reply(selectRatings(state.visits.map(toRow), req.query)));
  cy.intercept('GET', '**/rest/v1/cafes*', (req) => req.reply([KROEG, TAVERNE].filter((cafe) => req.query.id === `eq.${cafe.id}`)));
  return state;
}

/** Deze week twee ratings, en veel oudere. Eén rating staat in twee groepen, en één is van een groep waar je niet in zit. */
const VISITS: Visit[] = [
  { hoursAgo: 1, score: 5, groupIds: [ALFA.id, BETA.id], userId: FRIEND_ID },
  { hoursAgo: 2, score: 4 },
  { hoursAgo: 3, score: 1, groupIds: ['andere-groep'], userId: 'vreemde' },
  { hoursAgo: 4, score: 3, cafe: TAVERNE },
  ...Array.from({ length: 23 }, (_, index) => ({ hoursAgo: 24 * 30 + index, score: 2 })),
];

function openCafe() {
  get('home-hotspot').click();
  cy.location('pathname').should('equal', `/cafe/${KROEG.id}`);
}

describe('Info over het café van de hotspot (Story_021)', () => {
  it('AC1 tot AC3: naam, stad, gemiddelde en aantal over alles in mijn groepen, en de lijst per 20', () => {
    stubCafes(VISITS);
    openApp();
    get('home-hotspot').should('have.attr', 'aria-label').and('contain', KROEG.name);
    openCafe();
    get('group-members-button').should('not.exist');
    get('cafe-name').should('have.text', KROEG.name).and('have.attr', 'role', 'heading');
    get('cafe-city').should('have.text', KROEG.city);
    // (5 + 4 + 23 x 2) / 25 = 2,2. De rating in twee groepen telt één keer, die van de vreemde en van het andere café niet.
    get('cafe-count').should('have.text', '25 ratings');
    get('cafe-score').should('have.attr', 'aria-label', '2,2 van 5 sterren');

    const cards = () => get('cafe-feed').find('[data-testid="feed-card"]');
    cards().should('have.length', 20).first().should('contain.text', 'Vriend').and('contain.text', `${ALFA.name}, ${BETA.name}`);
    get('cafe-feed').find('[data-testid="feed-more"]').click();
    cards().should('have.length', 25).last().should('contain.text', 'Bier 26');
    get('cafe-feed').find('[data-testid="feed-more"]').should('not.exist');
    get('cafe-feed').find('[data-testid="feed-card-beer-name"]').then(($names) => {
      const names = $names.toArray().map((name) => name.textContent);
      // Bier 2 is van een vreemde en Bier 3 van een ander café.
      const expected = Array.from({ length: 27 }, (_, index) => `Bier ${index}`).filter((name) => !['Bier 2', 'Bier 3'].includes(name));
      expect(names).to.deep.equal(expected);
    });
    expectGoodButtons(['cafe-back']);
    get('tab-index').should('have.attr', 'aria-selected', 'true');
  });

  it('AC5: de pijl en de knop van de browser gaan terug naar het vorige scherm', () => {
    stubCafes(VISITS);
    openApp();
    openCafe();
    get('cafe-back').click();
    cy.location('pathname').should('equal', '/');
    get('home-hotspot').should('be.visible');
    openCafe();
    get('cafe-name').should('be.visible');
    cy.go('back');
    cy.location('pathname').should('equal', '/');
    get('home-hotspot').should('be.visible');
  });

  it('AC5: zonder vorig scherm gaat de pijl naar Home', () => {
    stubCafes(VISITS);
    openApp();
    cy.visit(`/cafe/${KROEG.id}`);
    get('cafe-name').should('be.visible');
    cy.waitForHydration();
    get('cafe-back').click();
    cy.location('pathname').should('equal', '/');
    get('home-week').should('be.visible');
  });

  it('AC5: de andere terugknoppen doen na een café nog hetzelfde', () => {
    stubCafes(VISITS);
    openApp();
    openCafe();
    get('tab-profiel').click();
    get('settings-button').click();
    get('settings-back').click();
    cy.location('pathname').should('equal', '/profiel');
    get('tab-groepen').click();
    get(`group-card-${BETA.id}`).click();
    cy.location('pathname').should('equal', `/groepen/${BETA.id}`);
    cy.get('[data-testid="group-back"]:visible').click();
    cy.location('pathname').should('equal', '/groepen');
  });

  it('een ander café begint leeg en bovenaan, zonder iets van het vorige', () => {
    const state = stubCafes(VISITS);
    openApp();
    openCafe();
    get('cafe-screen').scrollTo('bottom');
    get('tab-index').click();
    cy.then(() => {
      state.visits = [1, 2].map((hoursAgo) => ({ hoursAgo, cafe: TAVERNE }));
    });
    get('tab-profiel').click();
    get('tab-index').click();
    get('home-hotspot').should('contain.text', TAVERNE.name);
    cy.intercept('GET', '**/rest/v1/cafes*', { delay: 1000, body: [TAVERNE] });
    get('home-hotspot').click();
    get('cafe-skeleton').should('be.visible');
    get('cafe-name').should('not.exist');
    get('cafe-name').should('have.text', TAVERNE.name);
    get('cafe-screen').invoke('scrollTop').should('equal', 0);
    get('cafe-count').should('have.text', '2 ratings');
  });

  [
    { situation: 'een café dat niet bestaat', reply: { body: [] } },
    { situation: 'een ongeldig id', reply: { statusCode: 400, body: { code: '22P02', message: 'invalid input syntax for type uuid' } } },
  ].forEach(({ situation, reply }) => {
    it(`AC4: ${situation} geeft "Café niet gevonden", met een knop naar Home`, () => {
      stubCafes(VISITS);
      cy.intercept('GET', '**/rest/v1/cafes*', reply);
      openApp();
      cy.visit('/cafe/bestaat-niet');
      get('cafe-missing').should('contain.text', nl.cafe.notFound).and('contain.text', nl.cafe.notFoundText);
      cy.waitForHydration();
      get('cafe-home').should('have.text', nl.common.toHome).click();
      cy.location('pathname').should('equal', '/');
    });
  });

  it('AC4: bij een andere fout kan je opnieuw proberen, en later blijft staan wat er stond', () => {
    stubCafes(VISITS);
    cy.intercept('GET', '**/rest/v1/cafes*', { statusCode: 400, body: { message: 'fout' } });
    openApp();
    openCafe();
    cy.contains(nl.errors.cafeLoad).should('be.visible');
    get('cafe-missing').should('not.exist');
    cy.intercept('GET', '**/rest/v1/cafes*', { body: [KROEG] });
    get('cafe-retry').click();
    get('cafe-name').should('have.text', KROEG.name);

    cy.intercept('GET', '**/rest/v1/cafes*', { statusCode: 400, body: { message: 'fout' } }).as('failed');
    get('tab-profiel').click();
    cy.go('back');
    cy.wait('@failed');
    get('cafe-name').should('be.visible');
    get('cafe-retry').should('not.exist');
  });

  it('BR-69, AC2: lang commentaar is ingeklapt, en wie terugkomt vindt alles wat geladen was', () => {
    const state = stubCafes(VISITS);
    cy.intercept('GET', '**/rest/v1/ratings*', (req) =>
      req.reply(selectRatings(state.visits.map(toRow).map((row) => ({ ...row, review: LONG_REVIEW })), req.query)),
    );
    openApp();
    openCafe();
    const toggle = () => get('cafe-feed').find('[data-testid="feed-card-review-toggle"]');
    toggle().should('have.length', 20).first().should('contain.text', nl.common.showMore).click();
    toggle().first().should('contain.text', nl.common.showLess);
    toggle().eq(1).should('contain.text', nl.common.showMore);
    get('cafe-feed').find('[data-testid="feed-more"]').click();
    get('cafe-feed').find('[data-testid="feed-card"]').should('have.length', 25);
    get('tab-profiel').click();
    cy.go('back');
    cy.location('pathname').should('equal', `/cafe/${KROEG.id}`);
    get('cafe-feed').find('[data-testid="feed-card"]').should('have.length', 25);
  });

  it('mislukt "Meer laden", dan blijven het café en de lijst staan', () => {
    const state = stubCafes(VISITS);
    let isBroken = true;
    cy.intercept('GET', '**/rest/v1/ratings*', (req) => {
      if (isBroken && req.query.or !== undefined) req.reply({ statusCode: 400, body: { message: 'fout' } });
      else req.reply(selectRatings(state.visits.map(toRow), req.query));
    });
    openApp();
    openCafe();
    get('cafe-feed').find('[data-testid="feed-more"]').click();
    get('cafe-feed').find('[data-testid="feed-more-error"]').should('contain.text', nl.errors.feedLoad);
    get('cafe-feed').find('[data-testid="feed-card"]').should('have.length', 20);
    cy.then(() => {
      isBroken = false;
    });
    get('cafe-feed').find('[data-testid="feed-more"]').click();
    get('cafe-feed').find('[data-testid="feed-card"]').should('have.length', 25);
    get('feed-more-error').should('not.exist');
  });

  it('een uitgelogde bezoeker komt op login', () => {
    stubCafes(VISITS);
    cy.visit(`/cafe/${KROEG.id}`);
    cy.location('pathname').should('equal', '/login');
    get('cafe-name').should('not.exist');
  });

  it('zonder ratings in mijn groepen staat er geen score, maar een uitleg', () => {
    stubCafes([{ hoursAgo: 1, groupIds: ['andere-groep'] }]);
    openApp();
    cy.visit(`/cafe/${KROEG.id}`);
    get('cafe-name').should('have.text', KROEG.name);
    get('cafe-feed').should('contain.text', nl.cafe.noneText);
    get('cafe-score').should('not.exist');
    get('cafe-count').should('not.exist');
  });

  ([['nl', nl], ['fr', fr], ['en', en]] as const).forEach(([language, texts]) => {
    (['normal', 'white-on-black', 'black-on-white'] as const).forEach((displayMode) => {
      it(`DoD-9: elke staat past op 360 en 320 breed, in ${language} en ${displayMode}`, () => {
        const longCafe = { ...KROEG, name: 'Bierhuis De Gezellige Sint-Bernardusbrouwersgasten', city: 'Sint-Pieters-Woluwe' };
        const checkScreen = () => {
          [320, 360].forEach((width) => {
            cy.viewport(width, 740);
            expectTextFitsWidth('cafe-screen');
          });
          if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        };
        stubCafes(VISITS);
        cy.intercept('GET', '**/rest/v1/cafes*', { statusCode: 400, body: { message: 'fout' } });
        openApp({ language, displayMode });
        openCafe();
        cy.contains(texts.errors.cafeLoad).should('be.visible');
        expectGoodButtons(['cafe-back', 'cafe-retry']);
        checkScreen();

        cy.intercept('GET', '**/rest/v1/cafes*', { body: [longCafe] });
        get('cafe-retry').should('have.text', texts.common.retry).click();
        get('cafe-name').should('have.text', longCafe.name);
        get('cafe-feed').find('[data-testid="feed-more"]').should('have.text', texts.common.loadMore).invoke('outerHeight').should('be.gte', 48);
        checkScreen();

        cy.intercept('GET', '**/rest/v1/cafes*', { body: [] });
        cy.visit('/cafe/bestaat-niet');
        get('cafe-missing').should('contain.text', texts.cafe.notFound).and('contain.text', texts.cafe.notFoundText);
        expectGoodButtons(['cafe-home']);
        checkScreen();
      });
    });
  });

  ([['nl', nl, 'white-on-black'], ['fr', fr, 'black-on-white'], ['en', en, 'white-on-black']] as const).forEach(([language, texts, displayMode]) => {
    it(`DoD-9: in ${language} en ${displayMode}`, () => {
      stubCafes(VISITS);
      openApp({ language, displayMode });
      openCafe();
      get('cafe-count').should('have.text', texts.count.ratings.many.replace('{{number}}', '25'));
      get('cafe-feed').should('contain.text', texts.cafe.ratings);
      cy.contains(new RegExp(`^${texts.cafe.header}$`)).should('be.visible');
      get('cafe-back').should('have.attr', 'aria-label', texts.common.back);
      expectOnlyBlackAndWhite();
    });
  });
});

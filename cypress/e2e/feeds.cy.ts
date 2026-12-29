import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { selectRatings, stubBackend } from '../support/fakeBackend';
import { ALFA, BETA, expectGoodButtons, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';

/** Een tijd in het verleden zoals Supabase ze geeft, met microseconden. Twee ratings na elkaar hebben dezelfde tijd (BR-77). */
const timeOf = (index: number) => `${new Date(Date.now() - (Math.floor(index / 2) + 1) * 60 * 1000).toISOString().slice(0, 19)}.123456+00:00`;

const toRow = (index: number, groupIds: string[], id = `r${String(500 - index)}`) => ({
  id,
  user_id: MY_ID,
  beer_id: `bier-${id}`,
  score: (index % 5) + 1,
  created_at: timeOf(index),
  beer: { id: `bier-${id}`, name: `Bier ${id}`, created_at: CREATED },
  author: { username: 'test' },
  rating_shares: groupIds.map((group_id) => ({ group_id })),
});

/** Alfa heeft er 45, en elke derde is ook met Beta gedeeld. Daarna heeft Beta er nog 5 oudere. */
const ALFA_ROWS = Array.from({ length: 45 }, (_, index) => toRow(index, index % 3 === 0 ? [ALFA.id, BETA.id] : [ALFA.id]));
const BETA_ROWS = Array.from({ length: 5 }, (_, index) => toRow(45 + index, [BETA.id]));

const DAY = 24 * 60 * 60 * 1000;
/** Telkens één rating die net in een kortere periode niet meer past. */
const [THIS_WEEK, THIS_MONTH, THIS_YEAR, OLDER] = [3, 20, 200, 500].map((days, index) => ({
  ...toRow(60 + index, [ALFA.id], `oud${days}`),
  created_at: new Date(Date.now() - days * DAY).toISOString(),
}));
const PERIOD_ROWS = [...ALFA_ROWS.slice(0, 5), THIS_WEEK, THIS_MONTH, THIS_YEAR, OLDER];

interface Feeds {
  rows: ReturnType<typeof toRow>[];
  /** Alle vragen naar een feed: het eerste stuk of een volgend. */
  limits: string[];
  /** Wacht zo lang met de feed van Beta. */
  betaDelay: number;
  /** Wacht zo lang met een feed die een periode heeft. */
  periodDelay: number;
  /** Wacht zo lang met "Meer laden". */
  moreDelay: number;
  failMore: boolean;
  failFeed: boolean;
}

function stubFeeds(rows = [...ALFA_ROWS, ...BETA_ROWS]): Feeds {
  const feeds: Feeds = { rows, limits: [], betaDelay: 0, periodDelay: 0, moreDelay: 0, failMore: false, failFeed: false };
  stubBackend();
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => {
    const isFeed = req.query['rating_shares.group_id'] !== undefined && req.query.limit !== undefined;
    if (isFeed) feeds.limits.push(String(req.query.limit));
    if ((feeds.failMore && req.query.or !== undefined) || (feeds.failFeed && isFeed)) {
      req.reply({ statusCode: 400, body: { message: 'fout' } });
      return;
    }
    const isBetaOnly = isFeed && !String(req.query['rating_shares.group_id']).includes(ALFA.id);
    const hasPeriod = isFeed && req.query.created_at !== undefined;
    const firstDelay = (isBetaOnly ? feeds.betaDelay : 0) + (hasPeriod ? feeds.periodDelay : 0);
    const delay = req.query.or !== undefined ? feeds.moreDelay : firstDelay;
    req.reply({ body: selectRatings(feeds.rows, req.query), delay });
  });
  return feeds;
}

const expectMyRatings = (rows: ReturnType<typeof toRow>[]) =>
  get('rating-card-beer-name').should(($names) => expect($names.toArray().map((name) => name.textContent)).to.deep.equal(namesOf(rows)));
const namesOf = (rows: ReturnType<typeof toRow>[]) => rows.map((row) => row.beer.name);
const expectNames = (rows: ReturnType<typeof toRow>[], section = 'home-feed') => {
  // In één controle, zodat Cypress blijft proberen tot de lijst klaar is.
  get(section).should(($section) => {
    const shown = $section.find('[data-testid="feed-card-beer-name"]').toArray();
    expect(shown.map((element) => element.textContent)).to.deep.equal(namesOf(rows));
  });
};
const loadMore = (section = 'home-feed') => get(section).find('[data-testid="feed-more"]').click();

describe('De feed van al mijn groepen, per periode, en van één groep (Story_022 en Story_029)', () => {
  it('AC1, AC3, BR-76 tot BR-78: Home laadt alles per 20, zonder dubbels, en dan is de knop weg', () => {
    stubFeeds();
    openApp();
    const all = [...ALFA_ROWS, ...BETA_ROWS];
    expectNames(all.slice(0, 20));
    get('feed-card').first().should('contain.text', `${ALFA.name}, ${BETA.name}`);
    get('feed-more').should('have.text', nl.common.loadMore);
    expectGoodButtons(['feed-more']);
    loadMore();
    expectNames(all.slice(0, 40));
    loadMore();
    expectNames(all);
    get('feed-more').should('not.exist');
  });

  it('BR-77: een nieuwe rating tijdens het laden geeft geen dubbel en geen gat', () => {
    const feeds = stubFeeds();
    openApp();
    expectNames(feeds.rows.slice(0, 20));
    cy.then(() => feeds.rows.unshift({ ...toRow(0, [ALFA.id], 'nieuw'), created_at: '2099-01-01T00:00:00.5+00:00' }));
    loadMore();
    cy.then(() => expectNames(feeds.rows.slice(1, 41)));
  });

  it('Story_029: elke periode toont alleen ratings die niet ouder zijn, over al mijn groepen', () => {
    stubFeeds(PERIOD_ROWS);
    openApp();
    get('feed-period-all').should('have.attr', 'aria-checked', 'true');
    expectNames(PERIOD_ROWS);
    ([['day', 5], ['week', 6], ['month', 7], ['year', 8], ['all', 9]] as const).forEach(([period, count]) => {
      get(`feed-period-${period}`).click().should('have.attr', 'aria-checked', 'true');
      cy.get('[data-testid^="feed-period-"][aria-checked="true"]').should('have.length', 1);
      expectNames(PERIOD_ROWS.slice(0, count));
    });
    cy.get('[data-testid^="feed-filter-"]').should('not.exist');
  });

  it('Story_029: "Meer laden" en terugkeren houden de gekozen periode', () => {
    stubFeeds([...ALFA_ROWS, THIS_WEEK]);
    openApp();
    get('feed-period-day').click();
    expectNames(ALFA_ROWS.slice(0, 20));
    loadMore();
    expectNames(ALFA_ROWS.slice(0, 40));
    get('tab-profiel').click();
    get('tab-index').click();
    get('feed-period-day').should('have.attr', 'aria-checked', 'true');
    expectNames(ALFA_ROWS.slice(0, 40));
    loadMore();
    expectNames(ALFA_ROWS);
    get('feed-more').should('not.exist');
  });

  it('Story_029: een periode zonder ratings zegt dat, en niet dat er nog nooit een rating was', () => {
    stubFeeds([OLDER]);
    openApp();
    expectNames([OLDER]);
    get('feed-period-week').click();
    get('home-feed').should('contain.text', nl.home.noPeriodTitle).and('contain.text', nl.home.noPeriodText).and('not.contain.text', nl.ratings.noneTitle);
  });

  it('AC5: wie snel van periode wisselt, ziet eerst een skelet en nooit de vorige keuze', () => {
    const rows = [...ALFA_ROWS, THIS_WEEK];
    const feeds = stubFeeds(rows);
    openApp();
    expectNames(rows.slice(0, 20));
    cy.then(() => {
      feeds.periodDelay = 1500;
      feeds.rows = [...ALFA_ROWS.slice(0, 3), THIS_WEEK];
    });
    get('feed-period-day').click();
    get('feed-skeleton').should('be.visible');
    get('feed-card').should('not.exist');
    get('feed-period-all').click();
    expectNames([...ALFA_ROWS.slice(0, 3), THIS_WEEK]);
    cy.wait(2000);
    expectNames([...ALFA_ROWS.slice(0, 3), THIS_WEEK]);

    // Ook "Meer laden" van de vorige keuze komt er niet meer bij, al is het antwoord later dan de tik (review N71).
    cy.then(() => {
      feeds.periodDelay = 0;
      feeds.moreDelay = 1500;
      feeds.rows = rows;
    });
    get('tab-profiel').click();
    get('tab-index').click();
    expectNames(rows.slice(0, 20));
    loadMore();
    cy.then(() => {
      feeds.rows = [...ALFA_ROWS.slice(0, 3), THIS_WEEK];
    });
    get('feed-period-day').click();
    expectNames(ALFA_ROWS.slice(0, 3));
    cy.wait(2000);
    expectNames(ALFA_ROWS.slice(0, 3));
  });

  it('AC4: mislukt "Meer laden", dan blijft de lijst staan en kan je opnieuw proberen', () => {
    const feeds = stubFeeds();
    feeds.failMore = true;
    openApp();
    loadMore();
    get('feed-more-error').should('contain.text', nl.errors.feedLoad);
    expectNames(ALFA_ROWS.slice(0, 20));
    cy.then(() => {
      feeds.failMore = false;
    });
    loadMore();
    get('feed-more-error').should('not.exist');
    expectNames(ALFA_ROWS.slice(0, 40));
  });

  it('mislukt de feed van een periode, dan staat er een fout met een knop om opnieuw te proberen', () => {
    const feeds = stubFeeds();
    openApp();
    get('feed-card').should('exist');
    cy.then(() => {
      feeds.failFeed = true;
    });
    get('feed-period-week').click();
    get('feed-error').should('contain.text', nl.errors.feedLoad);
    get('home-week').should('exist');
    cy.then(() => {
      feeds.failFeed = false;
    });
    get('feed-retry').click();
    expectNames(ALFA_ROWS.slice(0, 20));
  });

  it('Story_029: een knop brengt je terug naar boven, op Home, in een groep en bij Ratings', () => {
    stubFeeds();
    openApp();
    const expectScrollTop = (screen: () => Cypress.Chainable<JQuery<HTMLElement>>) => {
      screen().scrollTo(0, 200);
      get('scroll-top').should('not.exist');
      screen().scrollTo(0, 1500);
      get('scroll-top').should('be.visible').and('have.attr', 'aria-label', nl.common.toTop);
      expectGoodButtons(['scroll-top']);
      get('scroll-top').click();
      screen().should(($screen) => expect($screen[0].scrollTop).to.equal(0));
      get('scroll-top').should('not.exist');
    };
    /** Het vak dat scrolt rond een element. */
    const scrollerOf = (testId: string) => () =>
      get(testId).first().parents().filter((_, parent) => getComputedStyle(parent).overflowY === 'auto' && parent.scrollHeight > parent.clientHeight + 1).first();
    get('feed-card').should('have.length', 20);
    expectScrollTop(() => get('home-screen'));
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('group-feed').find('[data-testid="feed-card"]').should('have.length', 20);
    expectScrollTop(scrollerOf('group-members-button'));
    get('tab-mijn-ratings').click();
    get('rating-card').should('have.length', 20);
    expectScrollTop(scrollerOf('ratings-search'));
  });

  it('AC7: wie weggaat en terugkomt, vindt alles terug op dezelfde plaats, ook met een nieuwe rating', () => {
    const feeds = stubFeeds();
    openApp();
    loadMore();
    expectNames(ALFA_ROWS.slice(0, 40));
    get('home-screen').scrollTo(0, 3000);
    get('tab-profiel').click();
    cy.then(() => {
      feeds.limits = [];
      feeds.rows.unshift({ ...toRow(0, [ALFA.id], 'nieuw'), created_at: '2099-01-01T00:00:00.5+00:00' });
    });
    get('tab-index').click();
    cy.then(() => expectNames(feeds.rows.slice(0, 41)));
    cy.then(() => expect(feeds.limits, 'één aanvraag voor alles wat er stond').to.deep.equal(['41']));
    get('home-screen').invoke('scrollTop').should('be.greaterThan', 2500);
  });

  it('BR-77 (review N69): na het joinen van een groep zijn ook al haar oudere ratings te bereiken', () => {
    // Alfa heeft er 10, Beta 50. De laatste van Alfa staat op de 20ste plaats, dus het nieuwe begin eindigt erop.
    const joinedRows = Array.from({ length: 60 }, (_, index) => toRow(index, [index < 20 && index % 2 === 1 ? ALFA.id : BETA.id]));
    const alfaRows = joinedRows.filter((row) => row.rating_shares[0].group_id === ALFA.id);
    let hasJoined = false;
    stubFeeds(joinedRows);
    cy.intercept('GET', '**/rest/v1/groups*', (req) =>
      req.reply(
        [ALFA, BETA]
          .filter((group) => hasJoined || group.id === ALFA.id)
          .map((group) => ({ ...group, invite_code: 'ABC234', created_by: MY_ID, created_at: CREATED, group_members: [{ count: 1 }] })),
      ),
    );
    openApp();
    expectNames(alfaRows);
    get('feed-more').should('not.exist');

    get('tab-groepen').click();
    cy.then(() => {
      hasJoined = true;
    });
    get('tab-index').click();
    expectNames(joinedRows.slice(0, 20));
    loadMore();
    expectNames(joinedRows.slice(0, 40));
    loadMore();
    expectNames(joinedRows);
    get('feed-more').should('not.exist');
  });

  it('AC2, AC3: het groepsdetail toont de volledige feed van alleen die groep', () => {
    stubFeeds();
    openApp();
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('group-feed').scrollIntoView().should('contain.text', nl.group.feed);
    expectNames(ALFA_ROWS.slice(0, 20), 'group-feed');
    loadMore('group-feed');
    expectNames(ALFA_ROWS.slice(0, 40), 'group-feed');
    loadMore('group-feed');
    expectNames(ALFA_ROWS, 'group-feed');
    cy.get('[data-testid="group-feed"] [data-testid="feed-more"]').should('not.exist');
  });

  it('AC3, AC4, AC7: ook in een groep blijft de lijst staan na een fout en na het terugkeren', () => {
    const feeds = stubFeeds();
    openApp();
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    expectNames(ALFA_ROWS.slice(0, 20), 'group-feed');
    cy.then(() => {
      feeds.failMore = true;
    });
    loadMore('group-feed');
    get('group-feed').find('[data-testid="feed-more-error"]').should('contain.text', nl.errors.feedLoad);
    expectNames(ALFA_ROWS.slice(0, 20), 'group-feed');
    cy.then(() => {
      feeds.failMore = false;
    });
    loadMore('group-feed');
    expectNames(ALFA_ROWS.slice(0, 40), 'group-feed');
    get('tab-profiel').click();
    cy.go('back');
    get('group-members-button').should('exist');
    expectNames(ALFA_ROWS.slice(0, 40), 'group-feed');
  });

  it('een andere groep begint met haar eigen feed, zonder iets van de vorige', () => {
    const feeds = stubFeeds([...ALFA_ROWS.map((row) => ({ ...row, rating_shares: [{ group_id: ALFA.id }] })), ...BETA_ROWS]);
    openApp();
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    expectNames(ALFA_ROWS.slice(0, 20), 'group-feed');
    cy.then(() => {
      feeds.betaDelay = 1000;
    });
    cy.get('[data-testid="group-back"]:visible').click();
    get(`group-card-${BETA.id}`).click();
    cy.location('pathname').should('equal', `/groepen/${BETA.id}`);
    cy.get('[data-testid="group-feed"] [data-testid="feed-card"]').should('not.exist');
    expectNames(BETA_ROWS, 'group-feed');
  });

  it('het groepsdetail: mislukt alleen de feed, dan blijft de groep staan, en een lege groep zegt dat', () => {
    const feeds = stubFeeds(ALFA_ROWS);
    openApp();
    get('home-hotspot').should('not.exist');
    get('feed-card').should('exist');
    cy.then(() => {
      feeds.failFeed = true;
    });
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('feed-error').should('contain.text', nl.errors.feedLoad);
    get('group-members-button').should('exist');
    cy.then(() => {
      feeds.failFeed = false;
      feeds.rows = [];
    });
    cy.get('[data-testid="group-feed"] [data-testid="feed-retry"]').click();
    get('group-feed').should('contain.text', nl.group.noFeedText);
  });

  it('AC6: Mijn ratings toont er 20 tegelijk, en zoekt, sorteert en telt over alles', () => {
    stubFeeds();
    openApp();
    get('tab-mijn-ratings').click();
    cy.contains('50 bieren').should('be.visible');
    get('rating-card').should('have.length', 20);
    get('ratings-more').scrollIntoView().should('have.text', nl.common.loadMore);
    expectGoodButtons(['ratings-more']);
    get('ratings-more').click();
    get('rating-card').should('have.length', 40);
    get('ratings-more').click();
    get('rating-card').should('have.length', 50);
    get('ratings-more').should('not.exist');

    get('ratings-sort-recent').click();
    get('rating-card').should('have.length', 20);
    expectMyRatings(ALFA_ROWS.slice(0, 20));
    get('ratings-search').type(BETA_ROWS[4].beer.name);
    expectMyRatings([BETA_ROWS[4]]);
    get('ratings-search').clear();
    get('rating-card').should('have.length', 20);
  });

  ([['nl', nl], ['fr', fr], ['en', en]] as const).forEach(([language, texts]) => {
    (['normal', 'white-on-black', 'black-on-white'] as const).forEach((displayMode) => {
      it(`DoD-9: Home past op 360 en 320 breed, met knoppen van 48, in ${language} en ${displayMode}`, () => {
        const beer = { id: 'lang', name: 'Westmalle Trappist Tripel Oude Geuze Extra', created_at: CREATED };
        const feeds = stubFeeds(ALFA_ROWS.map((row) => ({ ...row, beer, rating_shares: [{ group_id: ALFA.id }, { group_id: BETA.id }] })));
        openApp({ language, displayMode });
        ['all', 'day', 'week', 'month', 'year'].map((period) => `feed-period-${period}`).forEach((id) => {
          get(id).should('have.attr', 'role', 'checkbox').and('have.attr', 'aria-label').and('match', /\S/);
          get(id).invoke('outerHeight').should('be.gte', 48);
        });
        const checkWidths = () =>
          [320, 360].forEach((width) => {
            cy.viewport(width, 740);
            expectTextFitsWidth('home-screen');
          });
        get('feed-more').should('have.text', texts.common.loadMore);
        expectGoodButtons(['feed-more']);
        checkWidths();
        cy.then(() => {
          feeds.failFeed = true;
        });
        get('feed-period-week').click();
        get('feed-error').should('contain.text', texts.errors.feedLoad);
        get('feed-retry').should('have.text', texts.common.retry);
        expectGoodButtons(['feed-retry']);
        checkWidths();
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
      });
    });
  });

  ([['nl', nl, 'black-on-white'], ['fr', fr, 'white-on-black'], ['en', en, 'black-on-white']] as const).forEach(([language, texts, displayMode]) => {
    it(`DoD-9: in ${language} en ${displayMode}`, () => {
      const feeds = stubFeeds();
      feeds.failMore = true;
      openApp({ language, displayMode });
      loadMore();
      get('feed-more-error').should('contain.text', texts.errors.feedLoad);
      get('feed-more').should('have.text', texts.common.loadMore);
      expectOnlyBlackAndWhite();
      get('tab-groepen').click();
      get(`group-card-${ALFA.id}`).click();
      get('group-feed').should('contain.text', texts.group.feed);
      get('group-feed').find('[data-testid="feed-card"]').should('have.length', 20);
      expectOnlyBlackAndWhite();
    });
  });
});

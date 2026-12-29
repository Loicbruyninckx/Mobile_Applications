import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { selectRatings, stubBackend } from '../support/fakeBackend';
import { ALFA, expectGoodButtons, expectPhotoLoaded, FRIEND_ID, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';
const KROEG = { id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED };
const LONG_REVIEW = 'Fruitig en fris, met een zachte bittere afdronk die lang blijft hangen. '.repeat(6).trim();
const GREEN = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="green"/></svg>';

/** Van een vriend, met alles erop en eraan. */
const FULL = {
  id: 'vol',
  user_id: FRIEND_ID,
  beer_id: 'duvel',
  cafe_id: KROEG.id,
  score: 5,
  review: LONG_REVIEW,
  photo_url: `${FRIEND_ID}/foto.jpg`,
  latitude: 50.88,
  longitude: 4.7,
  location_label: 'Oude Markt',
  created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  beer: { id: 'duvel', name: 'Duvel', brewery: 'Moortgat', style: 'Sterk blond', created_at: CREATED },
  cafe: KROEG,
  author: { username: 'Vriend' },
  rating_shares: [{ group_id: ALFA.id }],
};
/** Van mezelf, met alleen een score. */
const BARE = {
  id: 'kaal',
  user_id: MY_ID,
  beer_id: 'orval',
  score: 3,
  created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  beer: { id: 'orval', name: 'Orval', created_at: CREATED },
  author: { username: 'test' },
  rating_shares: [{ group_id: ALFA.id }],
};
/** Van mezelf en met niemand gedeeld. */
const PRIVATE = { ...BARE, id: 'prive', beer_id: 'prive', score: 1, review: 'Enkel voor mij', beer: { ...BARE.beer, id: 'prive', name: 'Geheim bier' }, rating_shares: [] };

type FakeRating = typeof FULL | typeof BARE | typeof PRIVATE;
interface Backend {
  rows: FakeRating[];
  /** Zo antwoordt de database op de vraag naar één rating, in plaats van met de rij. */
  detailError?: { code: string; message: string };
  detailDelay: number;
}

/** Zonder `rating_shares` in de vraag naar één rating telt een groep niet, net als bij de echte database. */
function stubRatings(rows: FakeRating[] = [FULL, BARE, PRIVATE]): Backend {
  const backend: Backend = { rows, detailDelay: 0 };
  stubBackend();
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => {
    const isDetail = String(req.query.id ?? '').startsWith('eq.');
    if (isDetail && backend.detailError !== undefined) req.reply({ statusCode: 400, body: backend.detailError });
    else req.reply({ body: selectRatings(backend.rows, req.query), delay: isDetail ? backend.detailDelay : 0 });
  });
  cy.intercept('GET', '**/rest/v1/cafes*', { body: [KROEG] });
  cy.intercept('POST', '**/storage/v1/object/sign/photos', (req) =>
    req.reply(req.body.paths.map((path: string) => ({ path, signedURL: `/goed/${path}`, error: null }))),
  );
  cy.intercept('GET', '**/storage/v1/goed/**', { headers: { 'content-type': 'image/svg+xml' }, body: GREEN });
  return backend;
}

const expectOpen = (id: string, beer: string) => {
  cy.location('pathname').should('equal', `/details/${id}`);
  get('detail-beer-name').should('be.visible').and('have.text', beer);
};
const feedButton = (index: number) => get('home-feed').find('[data-testid="feed-card-open"]').eq(index);

describe('Een rating in detail (Story_023)', () => {
  it('review N73: in Mijn ratings zegt het label van de knop ook de plaats in de top en de datum', () => {
    stubRatings();
    openApp();
    get('tab-mijn-ratings').click();
    const labels = (texts: string[]) =>
      get('rating-card-open').should(($buttons) => {
        const found = $buttons.toArray().map((button) => button.getAttribute('aria-label') ?? '');
        texts.forEach((text, index) => expect(found[index]).to.contain(text));
      });
    labels([nl.ratings.rank.replace('{{rank}}', '1'), nl.ratings.rank.replace('{{rank}}', '2')]);
    get('ratings-sort-recent').click();
    // Op datum: de datum in het label is die van de kaart.
    get('rating-card-open').first().should(($button) => {
      const date = /\d{1,2} [a-z]{3}/.exec($button.text())?.[0];
      expect(date, 'datum op de kaart').to.match(/\d/);
      expect($button.attr('aria-label')).to.contain(date);
    });
  });

  it('AC1: een tik op een kaart toont de foto groot en alles over de rating', () => {
    stubRatings();
    openApp();
    // Het label vervangt voor TalkBack alle tekst in de knop, dus ook stijl, café, groep en tijdstip staan erin (review N73).
    const time = nl.time.hours.replace('{{number}}', '1');
    feedButton(0)
      .should('have.attr', 'aria-label', `Open de rating van Vriend voor Duvel, 5 van 5 sterren, Sterk blond, @ De Kroeg, Leuven, ${ALFA.name}, ${time}`)
      .and('have.attr', 'role', 'button');
    feedButton(0).click();
    expectOpen('vol', 'Duvel');
    get('detail-beer-name').should('have.attr', 'role', 'heading');
    expectPhotoLoaded('detail-photo');
    get('detail-photo').should(($photo) => {
      const { width, height } = $photo[0].getBoundingClientRect();
      expect(width, 'bijna zo breed als het scherm').to.be.greaterThan(300);
      expect(width / height).to.be.closeTo(4 / 3, 0.02);
    });
    get('detail-beer-info').should('have.text', 'Moortgat · Sterk blond');
    get('detail-stars').should('have.attr', 'aria-label', '5 van 5 sterren');
    get('detail-author').should('contain.text', 'Vriend').and('contain.text', String(new Date(FULL.created_at).getFullYear()));
    // Het volledige commentaar, zonder knop om het open te klappen.
    get('detail-review').should('contain.text', LONG_REVIEW).should(($text) => expect($text[0].scrollHeight).to.be.at.most($text[0].clientHeight + 1));
    get('detail-review-toggle').should('not.exist');
    get('detail-cafe').should('have.text', 'De Kroeg, Leuven');
    get('detail-location').should('contain.text', 'Oude Markt');
    get('tab-index').should('have.attr', 'aria-selected', 'true');
    expectGoodButtons(['detail-back']);
  });

  it('AC2: wat ontbreekt valt weg, en een eigen rating toont "Jij"', () => {
    stubRatings();
    openApp();
    feedButton(1).click();
    expectOpen('kaal', 'Orval');
    get('detail-author').should('contain.text', nl.common.you);
    ['detail-photo', 'detail-review', 'detail-cafe', 'detail-location', 'detail-beer-info'].forEach((id) => get(id).should('not.exist'));
  });

  (
    [
      ['foto', 'detail-photo', { photo_url: undefined }],
      ['commentaar', 'detail-review', { review: undefined }],
      ['café', 'detail-cafe', { cafe: undefined, cafe_id: undefined }],
    ] as const
  ).forEach(([part, testId, without]) => {
    it(`AC2: zonder ${part} valt alleen dat deel weg, zonder leeg vak`, () => {
      stubRatings([{ ...FULL, ...without }]);
      openApp();
      feedButton(0).click();
      expectOpen('vol', 'Duvel');
      const parts = ['detail-photo', 'detail-author', 'detail-review', 'detail-cafe', 'detail-location'];
      parts.filter((id) => id !== testId).forEach((id) => get(id).should('exist'));
      get(testId).should('not.exist');
      // De ruimte tussen twee delen blijft overal klein: er staat nergens een leeg vak.
      get('detail-screen').should(($screen) => {
        const boxes = ['detail-photo', 'detail-beer-name', 'detail-stars', 'detail-author', 'detail-review', 'detail-cafe', 'detail-location']
          .flatMap((id) => $screen.find(`[data-testid="${id}"]`).toArray())
          .map((element) => element.getBoundingClientRect());
        boxes.slice(1).forEach((box, index) => expect(box.top - boxes[index].bottom, `ruimte voor deel ${index + 1}`).to.be.lessThan(60));
      });
    });
  });

  it('AC2: een foto die niet laadt, valt ook weg', () => {
    stubRatings();
    cy.intercept('GET', '**/storage/v1/goed/**', { statusCode: 404, body: '' });
    openApp();
    feedButton(0).click();
    expectOpen('vol', 'Duvel');
    get('detail-photo').should('not.exist');
  });

  it('AC1: een tik op het commentaar opent de rating ook, zonder extra stop voor de Tab-toets, en "Meer tonen" niet', () => {
    stubRatings();
    openApp();
    get('feed-card-review-toggle').click();
    cy.location('pathname').should('equal', '/');
    get('feed-card-review-toggle').should('contain.text', nl.common.showLess);
    get('feed-card-review').parents('[tabindex="0"]').should('not.exist');
    get('feed-card').first().find('button, [role="button"]').each(($button) => {
      expect($button.find('button, [role="button"]'), 'geen knop in een knop').to.have.length(0);
    });
    get('feed-card-review').click();
    expectOpen('vol', 'Duvel');
  });

  it('AC1, AC4, BR-79: vanuit Mijn ratings opent ook een eigen rating die met niemand gedeeld is', () => {
    stubRatings();
    openApp();
    get('tab-mijn-ratings').click();
    // De eerste kaart is groot, de tweede is een rij.
    get('rating-card-open').eq(0).should('have.attr', 'aria-label').and('contain', 'test').and('contain', 'Orval');
    get('rating-card-open').eq(0).click();
    expectOpen('kaal', 'Orval');
    get('detail-back').click();
    cy.location('pathname').should('equal', '/mijn-ratings');
    get('rating-card-open').eq(1).click();
    expectOpen('prive', 'Geheim bier');
    get('detail-review').should('contain.text', 'Enkel voor mij');
    get('detail-back').click();
    cy.location('pathname').should('equal', '/mijn-ratings');
  });

  it('AC4: terug gaat naar de groep of het café waar je vandaan kwam', () => {
    stubRatings();
    openApp();
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('group-feed').find('[data-testid="feed-card-open"]').first().click();
    expectOpen('vol', 'Duvel');
    get('detail-back').click();
    cy.location('pathname').should('equal', `/groepen/${ALFA.id}`);
    get('group-members-button').should('exist');

    cy.visit(`/cafe/${KROEG.id}`);
    get('cafe-feed').find('[data-testid="feed-card-open"]').first().click();
    expectOpen('vol', 'Duvel');
    cy.go('back');
    cy.location('pathname').should('equal', `/cafe/${KROEG.id}`);
    // De lijst staat nog waar ze stond, dus de naam kan net boven het beeld staan.
    get('cafe-name').scrollIntoView().should('be.visible');
  });

  it('AC4: na een rechtstreekse link gaat terug naar Home', () => {
    stubRatings();
    openApp();
    cy.visit('/details/vol');
    expectOpen('vol', 'Duvel');
    cy.waitForHydration();
    get('detail-back').click();
    cy.location('pathname').should('equal', '/');
    get('home-week').should('be.visible');
  });

  it('AC5: een tweede rating toont eerst een skelet, bovenaan, en nooit de vorige', () => {
    const backend = stubRatings();
    openApp();
    feedButton(0).click();
    expectOpen('vol', 'Duvel');
    get('detail-screen').scrollTo('bottom');
    get('detail-back').click();
    cy.location('pathname').should('equal', '/');
    cy.then(() => {
      backend.detailDelay = 1000;
    });
    feedButton(1).click();
    get('detail-skeleton').should('be.visible');
    get('detail-beer-name').should('not.exist');
    expectOpen('kaal', 'Orval');
    get('detail-screen').invoke('scrollTop').should('equal', 0);
    get('detail-back').click();
    cy.location('pathname').should('equal', '/');
  });

  it('AC5: een laat antwoord van de vorige rating komt niet op het scherm van de tweede', () => {
    const backend = stubRatings();
    openApp();
    cy.then(() => {
      backend.detailDelay = 2000;
    });
    feedButton(0).click();
    get('detail-skeleton').should('be.visible');
    get('detail-back').click();
    cy.then(() => {
      backend.detailDelay = 0;
    });
    feedButton(1).click();
    expectOpen('kaal', 'Orval');
    cy.wait(2500);
    expectOpen('kaal', 'Orval');
    get('detail-photo').should('not.exist');
  });

  it('AC3: zonder internet volgt een melding, en daarna lukt "Opnieuw proberen"', () => {
    stubRatings();
    openApp();
    feedButton(0).should('exist');
    let isOffline = true;
    cy.intercept({ method: 'GET', url: /\/ratings\?(.*&)?id=eq\./, middleware: true }, (req) => {
      if (isOffline) req.destroy();
    });
    feedButton(0).click();
    cy.contains(nl.errors.ratingLoad, { timeout: 20000 }).should('be.visible');
    get('detail-missing').should('not.exist');
    cy.then(() => {
      isOffline = false;
    });
    get('detail-retry').click();
    expectOpen('vol', 'Duvel');
  });

  [
    { situation: 'een rating die weg is of waar je geen toegang toe hebt', id: 'weg', error: undefined },
    { situation: 'een ongeldig id', id: 'geen-uuid', error: { code: '22P02', message: 'invalid input syntax for type uuid' } },
  ].forEach(({ situation, id, error }) => {
    it(`AC3, BR-80: ${situation} is "Rating niet gevonden", met een knop naar Home`, () => {
      stubRatings().detailError = error;
      openApp();
      cy.visit(`/details/${id}`);
      get('detail-missing').should('contain.text', nl.detail.notFound).and('contain.text', nl.detail.notFoundText);
      get('detail-retry').should('not.exist');
      cy.waitForHydration();
      get('detail-home').click();
      cy.location('pathname').should('equal', '/');
    });
  });

  it('AC3: een andere fout kan je opnieuw proberen, en wat er stond blijft staan', () => {
    const backend = stubRatings();
    backend.detailError = { code: '500', message: 'fout' };
    openApp();
    feedButton(0).click();
    cy.contains(nl.errors.ratingLoad).should('be.visible');
    get('detail-missing').should('not.exist');
    cy.then(() => {
      backend.detailError = undefined;
    });
    get('detail-retry').click();
    expectOpen('vol', 'Duvel');

    cy.then(() => {
      backend.detailError = { code: '500', message: 'fout' };
    });
    get('tab-profiel').click();
    cy.go('back');
    cy.wait(500);
    expectOpen('vol', 'Duvel');
    get('detail-retry').should('not.exist');
  });

  it('AC3: wordt de rating intussen verwijderd, dan staat dat er bij het terugkeren', () => {
    const backend = stubRatings();
    openApp();
    feedButton(0).click();
    expectOpen('vol', 'Duvel');
    get('tab-profiel').click();
    cy.then(() => {
      backend.rows = [BARE];
    });
    cy.go('back');
    get('detail-missing').should('be.visible');
    get('detail-beer-name').should('not.exist');
  });

  it('AC6: wie uitgelogd is, komt op login', () => {
    stubRatings();
    cy.visit('/details/vol');
    cy.location('pathname').should('equal', '/login');
    get('detail-beer-name').should('not.exist');
  });

  ([['nl', nl], ['fr', fr], ['en', en]] as const).forEach(([language, texts]) => {
    (['normal', 'white-on-black', 'black-on-white'] as const).forEach((displayMode) => {
      it(`DoD-9: elke staat past op 360 en 320 breed, in ${language} en ${displayMode}`, () => {
        const backend = stubRatings([{ ...FULL, beer: { ...FULL.beer, name: 'Westmalle Trappist Tripel Oude Geuze Extra' } }]);
        const checkScreen = () => {
          [320, 360].forEach((width) => {
            cy.viewport(width, 740);
            expectTextFitsWidth('detail-screen');
          });
          if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        };
        backend.detailError = { code: '500', message: 'fout' };
        openApp({ language, displayMode });
        feedButton(0).should('have.attr', 'aria-label').and('contain', texts.detail.open.split('{{')[0]);
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        feedButton(0).click();
        cy.contains(new RegExp(`^${texts.detail.header}$`)).should('be.visible');
        cy.contains(texts.errors.ratingLoad).should('be.visible');
        get('detail-back').should('have.attr', 'aria-label', texts.common.back);
        expectGoodButtons(['detail-back', 'detail-retry']);
        checkScreen();

        cy.then(() => {
          backend.detailError = undefined;
        });
        get('detail-retry').click();
        get('detail-beer-name').should('contain.text', 'Westmalle');
        get('detail-location').should('contain.text', texts.location.openMap);
        checkScreen();

        // Zonder foto, commentaar en café, en met kaarten die minstens 48 hoog zijn.
        cy.then(() => {
          backend.rows = [BARE];
        });
        cy.visit('/');
        feedButton(0).should('contain.text', texts.common.you).invoke('outerHeight').should('be.gte', 48);
        cy.waitForHydration();
        feedButton(0).click();
        get('detail-author').should('contain.text', texts.common.you);
        checkScreen();

        cy.visit('/details/weg');
        get('detail-missing').should('contain.text', texts.detail.notFound).and('contain.text', texts.detail.notFoundText);
        expectGoodButtons(['detail-home']);
        checkScreen();
      });
    });
  });
});

import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { selectRatings, stubBackend } from '../support/fakeBackend';
import { ALFA, expectGoodButtons, FRIEND_ID, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';
const OUTSIDER_ID = '00000000-0000-4000-8000-000000000009';
const KROEG = { id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED };
const NAMES: Record<string, string | undefined> = { [MY_ID]: 'test', [FRIEND_ID]: 'Vriend' };

/** Ratings van een vriend, de nieuwste eerst. */
const ratingRows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `r${String(index).padStart(2, '0')}`,
    user_id: FRIEND_ID,
    beer_id: `bier-${index}`,
    cafe_id: KROEG.id,
    score: 4,
    created_at: new Date(Date.now() - (index + 1) * 60 * 60 * 1000).toISOString(),
    beer: { id: `bier-${index}`, name: `Bier ${index}`, created_at: CREATED },
    cafe: KROEG,
    author: { username: 'Vriend' },
    rating_shares: [{ group_id: ALFA.id }],
  }));

interface LikeBackend {
  likes: { rating_id: string; user_id: string }[];
  /** De ratings per vraag naar aantallen. */
  asked: string[][];
  /** Elke wijziging, zoals `POST r00`. */
  writes: string[];
  /** Zo antwoordt de database op elke vraag over likes. */
  failure?: { statusCode: number; code: string } | 'network';
  /** Alleen voor het bewaren. */
  writeFailure?: { statusCode: number; code: string } | 'network';
  likersFail: boolean;
  readDelay: number;
  writeDelay: number;
}

/** Een nagebootste tabel `rating_likes` met de regels van 009: één like per persoon, en geen naam van een buitenstaander. */
function stubLikes(start: Partial<LikeBackend> = {}, ratingCount = 2): LikeBackend {
  const backend: LikeBackend = { likes: [], asked: [], writes: [], likersFail: false, readDelay: 0, writeDelay: 0, ...start };
  stubBackend();
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => {
    expect(req.url, 'likes horen nooit in de vraag naar ratings').to.not.contain('rating_likes');
    req.reply(selectRatings(ratingRows(ratingCount), req.query));
  }).as('ratings');
  cy.intercept('GET', '**/rest/v1/cafes*', { body: [KROEG] });
  cy.intercept('**/rest/v1/rating_likes*', (req) => {
    const isWrite = req.method !== 'GET';
    const failure = backend.failure ?? (isWrite ? backend.writeFailure : undefined);
    if (failure === 'network') return req.destroy();
    if (failure !== undefined) return req.reply({ statusCode: failure.statusCode, body: { code: failure.code, message: 'fout' } });

    if (!isWrite && req.query.rating_id?.toString().startsWith('in.')) {
      const ids = String(req.query.rating_id).slice(4, -1).split(',').map((id) => id.replace(/"/g, ''));
      backend.asked.push(ids);
      const rows = backend.likes.filter((like) => ids.includes(like.rating_id)).map((like, index) => ({ id: String(index), ...like }));
      return req.reply({ body: rows, delay: backend.readDelay });
    }
    if (!isWrite) {
      if (backend.likersFail) return req.reply({ statusCode: 500, body: { code: '500', message: 'fout' } });
      const id = String(req.query.rating_id).replace('eq.', '');
      const rows = backend.likes.filter((like) => like.rating_id === id);
      return req.reply(rows.map(({ user_id }, index) => ({
        id: String(index),
        user_id,
        created_at: CREATED,
        ...(NAMES[user_id] !== undefined ? { profile: { username: NAMES[user_id] } } : {}),
      })));
    }

    const ratingId = req.method === 'POST' ? req.body.rating_id : String(req.query.rating_id).replace('eq.', '');
    const userId = req.method === 'POST' ? req.body.user_id : String(req.query.user_id).replace('eq.', '');
    backend.writes.push(`${req.method} ${ratingId}`);
    const exists = backend.likes.some((like) => like.rating_id === ratingId && like.user_id === userId);
    if (req.method === 'POST' && exists) return req.reply({ statusCode: 409, body: { code: '23505', message: 'dubbel' }, delay: backend.writeDelay });
    if (req.method === 'POST') backend.likes.push({ rating_id: ratingId, user_id: userId });
    else backend.likes = backend.likes.filter((like) => like.rating_id !== ratingId || like.user_id !== userId);
    return req.reply({ statusCode: req.method === 'POST' ? 201 : 204, body: '', delay: backend.writeDelay });
  });
  return backend;
}

const inFeed = (testId: string, index = 0, feed = 'home-feed') => get(feed).find(`[data-testid="feed-card"]`).eq(index).find(`[data-testid="${testId}"]`);
/** Het label zegt wat een tik doet. Vol of leeg hangt aan dezelfde waarde. */
const expectHeart = (heart: Cypress.Chainable<JQuery<HTMLElement>>, isLiked: boolean, beer = 'Bier 0') =>
  heart.should('have.attr', 'aria-label', (isLiked ? nl.likes.remove : nl.likes.add).replace('{{name}}', 'Vriend').replace('{{beer}}', beer));

describe('Likes (Story_025)', () => {
  it('AC1: een tik vult het hartje en telt mee, ook op het detail, na terugkeren en na herladen, en nog een tik haalt hem weg', () => {
    const backend = stubLikes({ likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
    openApp();
    expectHeart(inFeed('feed-card-like'), false);
    inFeed('feed-card-like-count').should('have.text', '1');
    inFeed('feed-card-like-count', 1).should('have.text', '0').and('not.have.attr', 'role');
    inFeed('feed-card-like').click();
    expectHeart(inFeed('feed-card-like'), true);
    inFeed('feed-card-like-count').should('have.text', '2');

    inFeed('feed-card-open').click();
    expectHeart(get('detail-like'), true);
    get('detail-like-count').should('have.text', '2');
    get('detail-likers').should('not.exist');
    get('detail-like').click();
    get('detail-like-count').should('have.text', '1');
    get('detail-back').click();
    expectHeart(inFeed('feed-card-like'), false);
    inFeed('feed-card-like-count').should('have.text', '1');

    inFeed('feed-card-like').click();
    inFeed('feed-card-like-count').should('have.text', '2');
    cy.wrap(backend).its('writes').should('deep.equal', ['POST r00', 'DELETE r00', 'POST r00']);
    cy.reload();
    expectHeart(inFeed('feed-card-like'), true);
    inFeed('feed-card-like-count').should('have.text', '2');
  });

  it('AC1: ook in een groep en bij een café', () => {
    stubLikes({ likes: [{ rating_id: 'r00', user_id: MY_ID }] });
    openApp();
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    expectHeart(inFeed('feed-card-like', 0, 'group-feed'), true);
    get('tab-index').click();
    get('home-hotspot').click();
    expectHeart(inFeed('feed-card-like', 0, 'cafe-feed'), true);
    inFeed('feed-card-like', 0, 'cafe-feed').click();
    inFeed('feed-card-like-count', 0, 'cafe-feed').should('have.text', '0');
    get('tab-groepen').click();
    expectHeart(inFeed('feed-card-like', 0, 'group-feed'), false);
  });

  it('AC2: snel tikken bewaart maar één keer', () => {
    const backend = stubLikes({ writeDelay: 1000 });
    openApp();
    inFeed('feed-card-like').dblclick();
    inFeed('feed-card-like').click();
    inFeed('feed-card-like-count').should('have.text', '1');
    cy.wait(1300);
    cy.wrap(backend).its('writes').should('deep.equal', ['POST r00']);
    inFeed('feed-card-like-count').should('have.text', '1');
    inFeed('feed-card-like').click();
    inFeed('feed-card-like-count').should('have.text', '0');
  });

  ([0, 150] as const).forEach((writeDelay) => {
    it(`AC2: tien tikken heel snel na elkaar, met een antwoord na ${writeDelay} ms: scherm en database zijn altijd gelijk`, () => {
      const backend = stubLikes({ writeDelay, likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
      openApp();
      inFeed('feed-card-like-count').should('have.text', '1');
      // Rechtstreeks in de browser, want Cypress wacht zelf tussen twee tikken.
      inFeed('feed-card-like').then(($heart) => {
        const win = $heart[0].ownerDocument.defaultView ?? window;
        Array.from({ length: 10 }, (_, index) => win.setTimeout(() => win.document.querySelector<HTMLElement>('[data-testid="feed-card-like"]')?.click(), index * 40));
      });
      cy.wait(1500);
      cy.then(() => {
        const mine = backend.likes.filter((like) => like.user_id === MY_ID);
        expect(mine.length, 'eigen likes in de database').to.be.at.most(1);
        expect(backend.writes.length, 'er is iets bewaard').to.be.greaterThan(0);
        // Elke bewaarde tik is het omgekeerde van de vorige: nooit twee keer hetzelfde na elkaar.
        backend.writes.forEach((write, index) => expect(write).to.equal(index % 2 === 0 ? 'POST r00' : 'DELETE r00'));
        expectHeart(inFeed('feed-card-like'), mine.length === 1);
        inFeed('feed-card-like-count').should('have.text', String(backend.likes.length));
      });
      get('feed-card-like-error').should('not.exist');
      cy.reload();
      cy.then(() => inFeed('feed-card-like-count').should('have.text', String(backend.likes.length)));
    });
  });

  it('AC1, AC2: wie liket en meteen het detail opent en terugkeert, ziet overal hetzelfde', () => {
    const backend = stubLikes({ writeDelay: 1500, likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
    openApp();
    inFeed('feed-card-like').click();
    inFeed('feed-card-open').click();
    cy.location('pathname').should('equal', '/details/r00');
    expectHeart(get('detail-like'), true);
    get('detail-like-count').should('have.text', '2');
    get('detail-back').click();
    expectHeart(inFeed('feed-card-like'), true);
    cy.wait(2000);
    expectHeart(inFeed('feed-card-like'), true);
    inFeed('feed-card-like-count').should('have.text', '2');
    cy.wrap(backend).its('writes').should('deep.equal', ['POST r00']);
  });

  it('AC3: mislukt het bewaren pas als je op het detail staat, dan springt het hartje op beide schermen terug', () => {
    stubLikes({ likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
    cy.intercept('POST', '**/rest/v1/rating_likes*', { statusCode: 500, body: { code: '500', message: 'fout' }, delay: 1500 });
    openApp();
    inFeed('feed-card-like').click();
    inFeed('feed-card-open').click();
    expectHeart(get('detail-like'), true);
    get('detail-like-error').should('have.text', nl.errors.likeSave);
    expectHeart(get('detail-like'), false);
    get('detail-like-count').should('have.text', '1');
    get('detail-back').click();
    expectHeart(inFeed('feed-card-like'), false);
    inFeed('feed-card-like-count').should('have.text', '1');
  });

  it('AC1: ook in de lijst van een topper, met dezelfde hartjes als op Home', () => {
    stubLikes({ likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
    // Beide ratings zijn van hetzelfde bier, dus het is een topper.
    const beer = { id: 'bier-0', name: 'Bier 0', created_at: CREATED };
    cy.intercept('GET', '**/rest/v1/ratings*', (req) => req.reply(selectRatings(ratingRows(2).map((row) => ({ ...row, beer_id: beer.id, beer })), req.query)));
    cy.intercept('GET', '**/rest/v1/beers*', { body: [beer] });
    openApp();
    get('top-beer-1').click();
    inFeed('feed-card-like-count', 0, 'topbeer-feed').should('have.text', '1');
    inFeed('feed-card-like', 0, 'topbeer-feed').click();
    inFeed('feed-card-like-count', 0, 'topbeer-feed').should('have.text', '2');
    get('topbeer-back').click();
    expectHeart(inFeed('feed-card-like'), true);
    inFeed('feed-card-like-count').should('have.text', '2');
  });

  it('BR-86: meer mensen van buiten mijn groepen staan er elk als "Onbekend", en tellen mee', () => {
    const outsiders = ['a1', 'a2', 'a3'].map((end) => `00000000-0000-4000-8000-0000000000${end}`);
    stubLikes({ likes: outsiders.map((user_id) => ({ rating_id: 'r00', user_id })) });
    openApp();
    inFeed('feed-card-like-count').should('have.text', '3').click();
    outsiders.forEach((id) => get(`liker-${id}`).should('have.text', nl.common.unknown));
    get('detail-likers').find('[data-testid^="liker-"]').should('have.length', 3);
  });

  it('een ander account op hetzelfde toestel ziet zijn eigen hartjes, ook als er nog een like onderweg is', () => {
    const backend = stubLikes({ writeDelay: 3000 });
    cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
    openApp();
    inFeed('feed-card-like').click();
    get('tab-profiel').click();
    get('logout-button').click();
    get('login-button').should('be.visible');
    const user = { id: FRIEND_ID, aud: 'authenticated', email: 'ander@voorbeeld.be', user_metadata: { username: 'Vriend', seen_intro: true } };
    cy.intercept('**/auth/v1/user*', { body: user });
    cy.intercept('**/auth/v1/token*', { body: { access_token: 'nep.nep.nep', token_type: 'bearer', expires_in: 3600, refresh_token: 'nep', user } });
    get('email-input').clear().type('ander@voorbeeld.be');
    get('password-input').clear().type('wachtwoord');
    get('login-button').click();
    inFeed('feed-card-like-count').should('have.text', '1');
    get('feed-card-like').first().should('have.attr', 'aria-label').and('contain', nl.likes.add.split('{{')[0].trim());
    cy.wait(3000);
    inFeed('feed-card-like-count').should('have.text', '1');
    cy.wrap(backend).its('likes').should('deep.equal', [{ rating_id: 'r00', user_id: MY_ID }]);
  });

  it('BR-83: een like die al via een ander toestel bestaat, telt als gelukt', () => {
    const backend = stubLikes();
    openApp();
    inFeed('feed-card-like-count').should('have.text', '0').then(() => backend.likes.push({ rating_id: 'r00', user_id: MY_ID }));
    inFeed('feed-card-like').click();
    cy.wrap(backend).its('writes').should('have.length', 1);
    expectHeart(inFeed('feed-card-like'), true);
    inFeed('feed-card-like-count').should('have.text', '1');
    get('feed-card-like-error').should('not.exist');
  });

  it('een traag antwoord van het laden zet een net gezet hartje niet terug', () => {
    const backend = stubLikes();
    openApp();
    inFeed('feed-card-like-count').should('have.text', '0').then(() => {
      backend.readDelay = 1500;
    });
    // Terug op Home laadt opnieuw. Tijdens dat laden tikt de gebruiker.
    get('tab-profiel').click();
    get('tab-index').click();
    cy.wrap(backend).its('asked').should('have.length.gte', 2);
    inFeed('feed-card-like').click();
    cy.then(() => {
      backend.likes = [];
    });
    cy.wait(2000);
    expectHeart(inFeed('feed-card-like'), true);
    inFeed('feed-card-like-count').should('have.text', '1');
  });

  ([['een fout van de database', { statusCode: 403, code: '42501' }], ['een tabel die ontbreekt', { statusCode: 404, code: 'PGRST205' }], ['geen verbinding', 'network']] as const).forEach(([name, writeFailure]) => {
    it(`AC3: bij ${name} springt het hartje terug met een melding`, () => {
      const backend = stubLikes({ writeFailure, likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
      openApp();
      inFeed('feed-card-like').click();
      inFeed('feed-card-like-error').should('have.text', nl.errors.likeSave);
      expectHeart(inFeed('feed-card-like'), false);
      inFeed('feed-card-like-count').should('have.text', '1');
      get('feed-card-like-error').should('have.length', 1).then(() => {
        backend.writeFailure = undefined;
      });
      inFeed('feed-card-like').click();
      get('feed-card-like-error').should('not.exist');
      inFeed('feed-card-like-count').should('have.text', '2');
    });
  });

  it('AC3 (review N76): antwoordt de server niet, dan springt het hartje na 15 seconden terug en kan je opnieuw tikken', () => {
    const backend = stubLikes({ likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
    cy.intercept({ method: 'POST', url: '**/rest/v1/rating_likes*', times: 1 }, { statusCode: 201, body: '', delay: 40000 });
    openApp();
    inFeed('feed-card-like').click();
    inFeed('feed-card-like-count').should('have.text', '2');
    cy.get('[data-testid="feed-card-like-error"]', { timeout: 20000 }).should('have.text', nl.errors.likeSave);
    expectHeart(inFeed('feed-card-like'), false);
    inFeed('feed-card-like-count').should('have.text', '1');
    inFeed('feed-card-like').click();
    get('feed-card-like-error').should('not.exist');
    inFeed('feed-card-like-count').should('have.text', '2');
    cy.wrap(backend).its('writes').should('deep.equal', ['POST r00']);
  });

  it('AC4, BR-86: een tik op het aantal toont wie likete, met jezelf bovenaan en een buitenstaander zonder naam', () => {
    stubLikes({ likes: [FRIEND_ID, OUTSIDER_ID, MY_ID].map((user_id) => ({ rating_id: 'r00', user_id })) });
    openApp();
    inFeed('feed-card-like-count').should('have.attr', 'aria-label', '3 likes. Toon wie').click();
    cy.location('pathname').should('equal', '/details/r00');
    const names = (expected: string[]) =>
      get('detail-likers').find('[data-testid^="liker-"]').should(($names) => expect($names.toArray().map((name) => name.textContent)).to.deep.equal(expected));
    get('detail-likers').should('contain.text', nl.likes.title);
    names([nl.common.you, 'Vriend', nl.common.unknown]);
    get('detail-like-count').should('have.attr', 'aria-expanded', 'true');
    // Je eigen naam volgt meteen als je je like weghaalt of opnieuw geeft.
    get('detail-like').click();
    names(['Vriend', nl.common.unknown]);
    get('detail-like').click();
    names([nl.common.you, 'Vriend', nl.common.unknown]);
    get('detail-like-count').click();
    get('detail-likers').should('not.exist');
    // Via de kaart zelf staat de lijst dicht, ook als ze de vorige keer open stond.
    get('detail-like-count').click();
    get('detail-likers').should('exist');
    get('detail-back').click();
    inFeed('feed-card-open').click();
    get('detail-like-count').should('be.visible');
    get('detail-likers').should('not.exist');
  });

  it('AC4: haal je de enige like weg, dan verdwijnt de lijst', () => {
    stubLikes({ likes: [{ rating_id: 'r00', user_id: MY_ID }] });
    openApp();
    inFeed('feed-card-like-count').should('have.attr', 'aria-label', '1 like. Toon wie').click();
    get(`liker-${MY_ID}`).should('have.text', nl.common.you);
    get('detail-like').click();
    get('detail-likers').should('not.exist');
    get('detail-like-count').should('have.text', '0').and('not.have.attr', 'role');
  });

  it('AC4: laadt de lijst niet, dan staat er een melding met "Opnieuw proberen"', () => {
    const backend = stubLikes({ likersFail: true, likes: [{ rating_id: 'r00', user_id: FRIEND_ID }] });
    openApp();
    inFeed('feed-card-like-count').click();
    get('likers-error').should('have.text', nl.errors.likersLoad).then(() => {
      backend.likersFail = false;
    });
    get('likers-retry').click();
    get(`liker-${FRIEND_ID}`).should('have.text', 'Vriend');
  });

  ([
    ['de tabel ontbreekt (PGRST205)', { statusCode: 404, code: 'PGRST205' }],
    ['de tabel ontbreekt (42P01)', { statusCode: 404, code: '42P01' }],
    ['de server faalt', { statusCode: 500, code: '500' }],
    ['de aanvraag valt weg', 'network'],
  ] as const).forEach(([name, failure]) => {
    it(`AC6, BR-87: ${name}, dan zijn er geen hartjes en geen melding, en werkt de rest`, () => {
      stubLikes({ failure });
      openApp();
      const expectNoHearts = (feed: string) => {
        get(feed).find('[data-testid="feed-card"]').should('have.length', 2);
        cy.wait(300);
        cy.get('[data-testid*="-like"], [data-testid$="-error"]').should('not.exist');
      };
      expectNoHearts('home-feed');
      get('home-hotspot').click();
      expectNoHearts('cafe-feed');
      get('tab-groepen').click();
      get(`group-card-${ALFA.id}`).click();
      expectNoHearts('group-feed');
      inFeed('feed-card-open', 0, 'group-feed').click();
      get('detail-beer-name').should('have.text', 'Bier 0');
      cy.wait(300);
      cy.get('[data-testid*="-like"], [data-testid$="-error"]').should('not.exist');
      cy.visit('/details/r00?likers=1');
      get('detail-beer-name').should('have.text', 'Bier 0');
      get('detail-likers').should('not.exist');
    });
  });

  it('vraagt de likes per stuk van 20, en na "Meer laden" alleen van de nieuwe ratings', () => {
    const backend = stubLikes({ likes: [{ rating_id: 'r25', user_id: FRIEND_ID }] }, 30);
    openApp();
    inFeed('feed-card-like-count', 19).should('have.text', '0').then(() => {
      expect(backend.asked.every((ids) => ids.length === 20)).to.equal(true);
      backend.asked = [];
    });
    get('feed-more').click();
    inFeed('feed-card-like-count', 25).should('have.text', '1').then(() => {
      expect(backend.asked.map((ids) => ids.length)).to.deep.equal([10]);
    });
  });

  ([['nl', nl], ['fr', fr], ['en', en]] as const).forEach(([language, texts]) => {
    it(`AC7: de privacytekst en het verwijderen van je account noemen de likes, in ${language}`, () => {
      stubLikes();
      openApp({ language });
      get('tab-profiel').click();
      get('delete-account-button').click();
      get('delete-account-screen').should('contain.text', texts.delete.goesLikes);
      cy.visit('/privacy');
      get('privacy-version').should('contain.text', '29');
      get('privacy-screen').should('contain.text', texts.privacy.data.likes).and('contain.text', texts.privacy.who.likes);
      get('privacy-screen').should('contain.text', { nl: 'ratings, likes', fr: "tes notes, tes j'aime", en: 'ratings, likes' }[language]);
    });

    (['normal', 'white-on-black', 'black-on-white'] as const).forEach((displayMode) => {
      it(`DoD-9: hartjes, melding en lijst passen op 320 breed, in ${language} en ${displayMode}`, () => {
        const backend = stubLikes({ likes: [{ rating_id: 'r00', user_id: MY_ID }, { rating_id: 'r00', user_id: OUTSIDER_ID }] });
        openApp({ language, displayMode });
        cy.viewport(320, 740);
        inFeed('feed-card-like').should('have.attr', 'aria-label', texts.likes.remove.replace('{{name}}', 'Vriend').replace('{{beer}}', 'Bier 0'));
        inFeed('feed-card-like-count').should('have.attr', 'aria-label', texts.count.likesShow.many.replace('{{number}}', '2')).then(() => {
          backend.writeFailure = { statusCode: 500, code: '500' };
        });
        inFeed('feed-card-like').click();
        inFeed('feed-card-like-error').should('have.text', texts.errors.likeSave);
        expectTextFitsWidth('home-screen');
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        inFeed('feed-card-like-count').click();
        get(`liker-${OUTSIDER_ID}`).should('have.text', texts.common.unknown).scrollIntoView();
        expectGoodButtons(['detail-like', 'detail-like-count']);
        expectTextFitsWidth('detail-screen');
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
      });
    });
  });
});

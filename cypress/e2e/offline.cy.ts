import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';
import { choosePhoto } from '../support/photo';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const MESSAGE = 'Geen internet. Je ziet misschien oude gegevens.';
const PLACE = { latitude: 50.8798, longitude: 4.7005 };
const NO_GROUP = 'Je zit nog in geen groep. Deze rating';
/** Langer dan de extra controle van de app na een wijziging (2 seconden). */
const AFTER_RECHECK_MS = 3000;

let online = true;

/**
 * Vervangt de status van de browser door een die de test zelf kiest, en geeft een vaste locatie.
 * Zonder `no-store` houdt Chrome een tweede, gelijke aanvraag tegen tot de eerste klaar is. Dan komt een antwoord nooit
 * echt te laat, en op Android kan dat wel (Story_007).
 */
function prepareWindow(win: Window) {
  const browserFetch = win.fetch.bind(win);
  win.fetch = (input, init) => browserFetch(input, { ...init, cache: 'no-store' });
  Object.defineProperty(win.navigator, 'onLine', { configurable: true, get: () => online });
  cy.stub(win.navigator.permissions, 'query').resolves({ state: 'granted' });
  cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((onFound: (position: object) => void) =>
    onFound({ coords: PLACE, timestamp: Date.now() }),
  );
}

/** Zet internet aan of uit. Offline mislukt ook elke aanvraag naar de nagebootste Supabase. */
function setOnline(value: boolean) {
  if (value) stubRequests();
  else cy.intercept('**/{rest,storage,auth}/v1/**', { forceNetworkError: true }).as('offlineRequest');
  cy.window().then((win) => {
    online = value;
    win.dispatchEvent(new win.Event(value ? 'online' : 'offline'));
  });
}

function stubRequests() {
  stubBackend();
  cy.intercept('GET', '**/rest/v1/beers*', { body: [{ id: 'bier', name: 'Testbier', created_at: '2026-01-01T12:00:00Z' }] });
  cy.intercept('POST', '**/rest/v1/rating_shares*', { statusCode: 201, body: [] }).as('share');
  cy.intercept('POST', '**/storage/v1/object/photos/**', { body: { Id: 'x', Key: 'photos/x' } });
  cy.intercept('POST', '**/rest/v1/ratings*', {
    statusCode: 201,
    body: { id: 'nieuw', user_id: USER_ID, beer_id: 'bier', score: 4, created_at: '2026-01-01T12:00:00Z' },
  }).as('save');
}

function openLogin() {
  stubRequests();
  cy.viewport(360, 740);
  cy.visit('/login', { onBeforeLoad: prepareWindow });
  cy.waitForHydration();
}

function openApp() {
  openLogin();
  cy.get('[data-testid="email-input"]').type('test@voorbeeld.be');
  cy.get('[data-testid="password-input"]').type('wachtwoord');
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="home-hotspot"]').should('exist');
}

/** Opent Toevoegen met een antwoord dat pas na 3 seconden komt, en gaat weg als de aanvraag echt vertrokken is. */
function startSlowAttempt(answer: { statusCode?: number; body: object }) {
  let received = false;
  cy.intercept('GET', '**/rest/v1/groups*', (req) => {
    received = true;
    req.reply({ ...answer, delay: 3000 });
  }).as('oldAttempt');
  cy.get('[data-testid="tab-toevoegen"]').click();
  cy.get('[data-testid="share-groups-loading"]').should(() => expect(received, 'aanvraag ontvangen').to.equal(true));
  cy.get('[data-testid="tab-profiel"]').click();
}

const banner = () => cy.get('[data-testid="offline-banner"]');

describe('Melding zonder internet (Story_007)', () => {
  beforeEach(() => {
    online = true;
  });

  it('AC1, AC7: de balk staat op login, wordt voorgelezen en verdwijnt met internet', () => {
    openLogin();
    banner().should('not.exist');
    setOnline(false);
    banner().should('be.visible').and('contain.text', MESSAGE);
    banner().should('have.attr', 'role', 'alert').and('have.attr', 'aria-live', 'polite');
    setOnline(true);
    banner().should('not.exist');
  });

  it('AC1: de balk staat boven elk scherm en duwt de inhoud omlaag', () => {
    openApp();
    setOnline(false);
    ['mijn-ratings', 'toevoegen', 'groepen', 'profiel', 'index'].forEach((tab) => {
      cy.get(`[data-testid="tab-${tab}"]`).click();
      banner().should('be.visible');
    });
    banner().then(($banner) => {
      const { top, bottom } = $banner[0].getBoundingClientRect();
      expect(top).to.equal(0);
      cy.get('[data-testid="home-screen"]').should(($home) => {
        expect($home[0].getBoundingClientRect().top).to.be.closeTo(bottom, 1);
      });
    });
    cy.get('[data-testid="feed-card"]').should('exist');
  });

  it('AC3: de balk flitst niet bij het opstarten met internet', () => {
    stubRequests();
    let bannerSeen = false;
    cy.visit('/login', {
      onBeforeLoad: (win) => {
        prepareWindow(win);
        new win.MutationObserver(() => {
          if (win.document.querySelector('[data-testid="offline-banner"]') !== null) bannerSeen = true;
        }).observe(win.document, { childList: true, subtree: true });
      },
    });
    cy.waitForHydration();
    cy.wait(AFTER_RECHECK_MS).then(() => expect(bannerSeen).to.equal(false));
  });

  it('AC1: starten zonder internet toont de balk op login', () => {
    online = false;
    openLogin();
    banner().should('be.visible');
  });

  [
    { tab: 'index', url: '**/rest/v1/ratings*', perLoad: 'home' },
    { tab: 'mijn-ratings', url: '**/rest/v1/ratings*', perLoad: 'ratings' },
    { tab: 'groepen', url: '**/rest/v1/groups*', perLoad: 'groepen' },
  ].forEach(({ tab, url, perLoad }) => {
    it(`AC2: ${perLoad} laadt precies één keer opnieuw als de verbinding terug is`, () => {
      let requests = 0;
      let perVisit = 0;
      openApp();
      cy.get('[data-testid="tab-profiel"]').click();
      cy.intercept({ method: 'GET', url, middleware: true }, () => {
        requests += 1;
      });
      cy.get(`[data-testid="tab-${tab}"]`).click();
      cy.wait(AFTER_RECHECK_MS).then(() => {
        perVisit = requests;
        expect(perVisit, 'verzoeken bij een gewoon bezoek').to.be.greaterThan(0);
      });
      setOnline(false);
      banner().should('exist');
      cy.then(() => {
        requests = 0;
      });
      setOnline(true);
      banner().should('not.exist');
      cy.wait(AFTER_RECHECK_MS).then(() => expect(requests, 'verzoeken na het herstel').to.equal(perVisit));
    });
  });

  it('Toevoegen voor het eerst geopend zonder internet: de groepen komen vanzelf als de verbinding terug is', () => {
    openApp();
    setOnline(false);
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="share-groups-loading"]').scrollIntoView().should('be.visible');
    cy.contains(NO_GROUP).should('not.exist');
    cy.get('[data-testid="review-input"]').type('Lekker fris');
    setOnline(true);
    FAKE_GROUPS.forEach((group) => cy.get(`[data-testid="group-chip-${group.id}"]`).should('exist'));
    cy.get('[data-testid="review-input"]').should('have.value', 'Lekker fris');
  });

  it('Toevoegen zegt niet "geen groep" als het laden mislukt, post dan niet, en laadt opnieuw met de knop', () => {
    let saved = 0;
    openApp();
    // Een 400 probeert Supabase niet vanzelf opnieuw, dus de fout komt meteen.
    cy.intercept('GET', '**/rest/v1/groups*', { statusCode: 400, body: { message: 'fout' } });
    cy.intercept({ method: 'POST', url: '**/rest/v1/ratings*', middleware: true }, () => {
      saved += 1;
    });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="share-groups-error"]').should('contain.text', 'Je groepen konden niet geladen worden.');
    cy.contains(NO_GROUP).should('not.exist');
    cy.get('[data-testid="share-groups-retry"]')
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'aria-label', 'Opnieuw proberen')
      .invoke('outerHeight')
      .should('be.gte', 48);

    cy.get('[data-testid="beer-search"]').type('Testbier');
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Je groepen zijn nog niet geladen.');
    cy.get('[data-testid="beer-selected"]').should('contain.text', 'Testbier');
    cy.then(() => expect(saved, 'niets gepost').to.equal(0));

    stubRequests();
    cy.get('[data-testid="share-groups-retry"]').click();
    FAKE_GROUPS.forEach((group) => cy.get(`[data-testid="group-chip-${group.id}"]`).should('exist'));
    cy.get('[data-testid="save-rating-button"]').click();
    cy.wait('@share')
      .its('request.body')
      .should('deep.equal', FAKE_GROUPS.map((group) => ({ rating_id: 'nieuw', group_id: group.id })));
  });

  it('Toevoegen zegt niet "geen groep" tijdens het laden, en wel als je echt in geen groep zit', () => {
    openApp();
    cy.intercept('GET', '**/rest/v1/groups*', { body: [], delay: 2000 });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="share-groups-loading"]').should('exist');
    cy.contains(NO_GROUP).should('not.exist');
    cy.contains(NO_GROUP).should('exist');
    cy.get('[data-testid="share-groups-loading"]').should('not.exist');
  });

  it('Posten tijdens het laden van de groepen bewaart niets en houdt het formulier (review N23)', () => {
    let saved = 0;
    openApp();
    cy.intercept('GET', '**/rest/v1/groups*', { body: [], delay: 8000 });
    cy.intercept({ method: 'POST', url: '**/rest/v1/ratings*', middleware: true }, () => {
      saved += 1;
    });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="beer-search"]').type('Testbier');
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Je groepen zijn nog niet geladen.');
    cy.get('[data-testid="share-groups-loading"]').should('exist');
    cy.get('[data-testid="beer-selected"]').should('contain.text', 'Testbier');
    cy.then(() => expect(saved, 'niets gepost').to.equal(0));
  });

  it('Wie in geen groep zit, kan gewoon posten, en de rating wordt met niemand gedeeld', () => {
    let shared = 0;
    openApp();
    cy.intercept('GET', '**/rest/v1/groups*', { body: [] });
    cy.intercept({ method: 'POST', url: '**/rest/v1/rating_shares*', middleware: true }, () => {
      shared += 1;
    });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.contains(NO_GROUP).should('exist');
    cy.get('[data-testid="beer-search"]').type('Testbier');
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="save-rating-button"]').click();
    cy.wait('@save').its('request.body').should('include', { score: 4 });
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    cy.then(() => expect(shared, 'niets gedeeld').to.equal(0));
  });

  it('Zonder groep, en daarna mislukt het herladen: geen "geen groep" meer, niet posten, en delen na "Opnieuw proberen"', () => {
    let saved = 0;
    openApp();
    cy.intercept('GET', '**/rest/v1/groups*', { body: [] });
    cy.intercept({ method: 'POST', url: '**/rest/v1/ratings*', middleware: true }, () => {
      saved += 1;
    });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.contains(NO_GROUP).should('exist');
    cy.get('[data-testid="beer-search"]').type('Testbier');
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="review-input"]').type('Lekker fris');

    // Intussen word je lid van een groep, maar het herladen mislukt.
    cy.intercept('GET', '**/rest/v1/groups*', { statusCode: 400, body: { message: 'fout' }, delay: 2000 });
    cy.get('[data-testid="tab-profiel"]').click();
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.contains(NO_GROUP).should('not.exist');
    cy.get('[data-testid="share-groups-loading"]').should('exist');
    cy.get('[data-testid="share-groups-error"]').should('contain.text', 'Je groepen konden niet geladen worden.');
    cy.contains(NO_GROUP).should('not.exist');

    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Je groepen zijn nog niet geladen.');
    cy.then(() => expect(saved, 'niets gepost').to.equal(0));

    stubRequests();
    cy.get('[data-testid="share-groups-retry"]').click();
    FAKE_GROUPS.forEach((group) => cy.get(`[data-testid="group-chip-${group.id}"]`).should('exist'));
    cy.get('[data-testid="beer-selected"]').should('contain.text', 'Testbier');
    cy.get('[data-testid="save-rating-button"]').click();
    cy.wait('@save').its('request.body').should('include', { score: 4, review: 'Lekker fris' });
    cy.wait('@share')
      .its('request.body')
      .should('deep.equal', FAKE_GROUPS.map((group) => ({ rating_id: 'nieuw', group_id: group.id })));
  });

  it('Een laat antwoord "geen groep" van een vorige poging verbergt de fout van de laatste poging niet', () => {
    openApp();
    startSlowAttempt({ body: [] });
    cy.intercept('GET', '**/rest/v1/groups*', { statusCode: 400, body: { message: 'fout' } });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="share-groups-error"]').should('exist');
    cy.wait('@oldAttempt');
    // Geeft het scherm tijd om het late antwoord te verwerken.
    cy.wait(500);
    cy.contains(NO_GROUP).should('not.exist');
    cy.get('[data-testid="share-groups-error"]').should('exist');
  });

  it('Een laat "geen groep" of een late fout van een vorige poging vervangt de groepen van de laatste poging niet', () => {
    [{ body: [] }, { statusCode: 400, body: { message: 'fout' } }].forEach((oldAnswer) => {
      openApp();
      startSlowAttempt(oldAnswer);
      stubRequests();
      cy.get('[data-testid="tab-toevoegen"]').click();
      cy.get(`[data-testid="group-chip-${FAKE_GROUPS[0].id}"]`).should('exist');
      cy.wait('@oldAttempt');
      // Geeft het scherm tijd om het late antwoord te verwerken.
      cy.wait(500);
      FAKE_GROUPS.forEach((group) => cy.get(`[data-testid="group-chip-${group.id}"]`).should('exist'));
      cy.contains(NO_GROUP).should('not.exist');
      cy.get('[data-testid="share-groups-error"]').should('not.exist');
      cy.clearLocalStorage();
    });
  });

  it('Zonder groep, en herladen zonder internet: de groepen komen vanzelf als de verbinding terug is', () => {
    openApp();
    cy.intercept('GET', '**/rest/v1/groups*', { body: [] });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.contains(NO_GROUP).should('exist');
    cy.get('[data-testid="review-input"]').type('Lekker fris');
    cy.get('[data-testid="tab-profiel"]').click();
    setOnline(false);
    cy.get('[data-testid="tab-toevoegen"]').click();
    // Supabase probeert het eerst zelf nog enkele keren.
    cy.get('[data-testid="share-groups-error"]', { timeout: 20000 }).should('exist');
    cy.contains(NO_GROUP).should('not.exist');
    setOnline(true);
    FAKE_GROUPS.forEach((group) => cy.get(`[data-testid="group-chip-${group.id}"]`).should('exist'));
    cy.get('[data-testid="share-groups-error"]').should('not.exist');
    cy.get('[data-testid="review-input"]').should('have.value', 'Lekker fris');
  });

  it('Wie in geen groep zit, kan ook na het wisselen van tab gewoon posten', () => {
    openApp();
    cy.intercept('GET', '**/rest/v1/groups*', { body: [] });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="beer-search"]').type('Testbier');
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    ['profiel', 'toevoegen', 'groepen', 'toevoegen'].forEach((tab) => cy.get(`[data-testid="tab-${tab}"]`).click());
    cy.contains(NO_GROUP).should('exist');
    cy.get('[data-testid="save-rating-button"]').click();
    cy.wait('@save').its('request.body').should('include', { score: 4 });
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
  });

  [
    { when: 'nog niet geladen', loadedBefore: false },
    { when: 'al geladen', loadedBefore: true },
  ].forEach(({ when, loadedBefore }) => {
    it(`Een verlopen sessie die niet vernieuwd raakt, geeft nooit "geen groep", met de groepen ${when} (review N22)`, () => {
      openApp();
      if (loadedBefore) {
        cy.get('[data-testid="tab-toevoegen"]').click();
        cy.get(`[data-testid="group-chip-${FAKE_GROUPS[1].id}"]`).click();
        cy.get('[data-testid="tab-profiel"]').click();
      }
      // Zonder login geeft de database geen fout, maar een lege lijst.
      let anonymousRequests = 0;
      cy.intercept('GET', '**/rest/v1/groups*', (req) => {
        anonymousRequests += 1;
        req.reply([]);
      });
      cy.intercept('POST', '**/auth/v1/token*', { forceNetworkError: true }).as('refresh');
      cy.window().then((win) => {
        const key = Object.keys(win.localStorage).find((name) => name.endsWith('-auth-token')) ?? '';
        const session = JSON.parse(win.localStorage.getItem(key) ?? '{}');
        win.localStorage.setItem(key, JSON.stringify({ ...session, expires_at: Math.floor(Date.now() / 1000) - 60 }));
      });
      cy.get('[data-testid="tab-toevoegen"]').click();
      cy.wait('@refresh');
      if (loadedBefore) {
        // Supabase probeert het vernieuwen ongeveer 25 seconden. Daarna staan de groepen en de keuze er nog.
        cy.wait(35000);
        cy.get(`[data-testid="group-chip-${FAKE_GROUPS[0].id}"]`).should('have.attr', 'aria-checked', 'true');
        cy.get(`[data-testid="group-chip-${FAKE_GROUPS[1].id}"]`).should('have.attr', 'aria-checked', 'false');
      } else {
        cy.get('[data-testid="share-groups-error"]', { timeout: 45000 }).should('contain.text', 'Je groepen konden niet geladen worden.');
        cy.get('[data-testid="share-groups-retry"]').should('exist');
      }
      cy.contains(NO_GROUP).should('not.exist');
      cy.then(() => expect(anonymousRequests, 'aanvragen zonder login').to.equal(0));
    });
  });

  it('AC4: staan er al groepen en mislukt het herladen, dan blijven de groepen en de keuze staan', () => {
    openApp();
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get(`[data-testid="group-chip-${FAKE_GROUPS[1].id}"]`).click();
    cy.intercept('GET', '**/rest/v1/groups*', { statusCode: 400, body: { message: 'fout' } }).as('failedReload');
    cy.get('[data-testid="tab-profiel"]').click();
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.wait('@failedReload');
    // Geeft het scherm tijd om de fout te verwerken.
    cy.wait(500);
    cy.get(`[data-testid="group-chip-${FAKE_GROUPS[0].id}"]`).should('have.attr', 'aria-checked', 'true');
    cy.get(`[data-testid="group-chip-${FAKE_GROUPS[1].id}"]`).should('have.attr', 'aria-checked', 'false');
    cy.get('[data-testid="share-groups-error"]').should('not.exist');
  });

  it('AC4, AC5, AC6: posten mislukt zonder internet, alles blijft staan en opnieuw posten bewaart één rating', () => {
    let saved = 0;
    openApp();
    cy.intercept({ method: 'POST', url: '**/rest/v1/ratings*', middleware: true }, () => {
      saved += 1;
    });
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="beer-search"]').type('Testbier');
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    choosePhoto();
    cy.get('[data-testid="location-status"]').should('contain.text', 'Locatie toegevoegd');
    cy.get('[data-testid="review-input"]').type('Lekker fris');
    cy.get(`[data-testid="group-chip-${FAKE_GROUPS[1].id}"]`).click();

    setOnline(false);
    // Weg en terug: het laden van de groepen mislukt, maar de keuze blijft.
    cy.get('[data-testid="tab-profiel"]').click();
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Geen internet. Je rating is niet gepost');

    const expectFormIntact = () => {
      cy.get('[data-testid="beer-selected"]').should('contain.text', 'Testbier');
      cy.get('[data-testid="photo-preview"]').should('exist');
      cy.get('[data-testid="location-status"]').should('contain.text', 'Locatie toegevoegd');
      cy.get('[data-testid="review-input"]').should('have.value', 'Lekker fris');
      FAKE_GROUPS.forEach((group) => cy.get(`[data-testid="group-chip-${group.id}"]`).should('exist'));
    };
    expectFormIntact();

    setOnline(true);
    banner().should('not.exist');
    cy.wait(AFTER_RECHECK_MS).then(() => expect(saved, 'niets automatisch gepost').to.equal(0));
    expectFormIntact();

    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    cy.wait('@save').its('request.body').should('include', { score: 4, review: 'Lekker fris', ...PLACE });
    cy.wait('@share').its('request.body').should('deep.equal', [{ rating_id: 'nieuw', group_id: FAKE_GROUPS[0].id }]);
    cy.then(() => expect(saved).to.equal(1));
  });
});

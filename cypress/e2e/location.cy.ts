import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';
import { choosePhoto } from '../support/photo';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const BEER = { id: 'bier', name: 'Testbier', created_at: '2026-01-01T12:00:00Z' };
const PLACE = { latitude: 50.8798, longitude: 4.7005 };
const DENIED = 1;
const TIMEOUT = 3;

type Answer = { place: { latitude: number; longitude: number } } | { errorCode: number };

/** De vragen om een locatie die de app aan de browser stelde. De test antwoordt zelf, zodat hij ook te laat kan antwoorden. */
let requests: ((answer: Answer) => void)[] = [];

/** Vervangt de locatie van de browser door een nagebootste. */
function stubGeolocation(win: Window, permission: 'granted' | 'prompt') {
  cy.stub(win.navigator.permissions, 'query').resolves({ state: permission });
  cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake(
    (onFound: (position: object) => void, onError: (error: object) => void) => {
      requests.push((answer) => {
        if ('place' in answer) onFound({ coords: answer.place, timestamp: Date.now() });
        else onError({ code: answer.errorCode });
      });
    },
  );
  cy.stub(win, 'open').as('open');
}

function openToevoegen(permission: 'granted' | 'prompt') {
  requests = [];
  stubBackend();
  cy.intercept('GET', '**/rest/v1/beers*', { body: [BEER] });
  cy.intercept('POST', '**/rest/v1/rating_shares*', { statusCode: 201, body: [] }).as('share');
  cy.intercept('POST', '**/storage/v1/object/photos/**', { body: { Id: 'x', Key: 'photos/x' } });
  cy.intercept('POST', '**/rest/v1/ratings*', {
    statusCode: 201,
    body: { id: 'nieuw', user_id: USER_ID, beer_id: 'bier', score: 4, created_at: '2026-01-01T12:00:00Z' },
  }).as('save');
  cy.viewport(360, 740);
  cy.visit('/login', { onBeforeLoad: (win) => stubGeolocation(win, permission) });
  cy.waitForHydration();
  cy.get('[data-testid="email-input"]').type('test@voorbeeld.be');
  cy.get('[data-testid="password-input"]').type('wachtwoord');
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="tab-toevoegen"]').click();
  cy.get('[data-testid="beer-search"]').type('Testbier');
  cy.get('[data-testid="beer-result"]').first().click();
  cy.get('[data-testid="star-4"]').click();
}

const status = () => cy.get('[data-testid="location-status"]');
const waitForRequests = (count: number) => cy.wrap({}).should(() => expect(requests).to.have.length(count));
const answer = (index: number, value: Answer) => cy.then(() => requests[index](value));
const post = () => cy.get('[data-testid="save-rating-button"]').click();

/** Knoppen zijn minstens 48 hoog en hebben een rol en een label (DoD-3). */
function isTouchFriendly(testId: string, label: string) {
  cy.get(`[data-testid="${testId}"]`)
    .should('have.attr', 'role', 'button')
    .and('have.attr', 'aria-label', label)
    .invoke('outerHeight')
    .should('be.gte', 48);
}

function expectSavedWithoutLocation() {
  cy.wait('@save').its('request.body').should((body) => {
    expect(body).to.have.property('photo_url');
    expect(body).to.not.have.any.keys('latitude', 'longitude', 'location_label');
  });
}

describe('Locatie bij een foto (Story_005)', () => {
  it('AC1, AC2, AC7: eerst uitleg, na de knop de locatie, en de coördinaten gaan mee', () => {
    openToevoegen('prompt');
    status().should('not.exist');
    choosePhoto();
    status().should('contain.text', 'Je groep ziet waar je bent.');
    waitForRequests(0);

    isTouchFriendly('location-add', 'Locatie toevoegen');
    cy.get('[data-testid="location-add"]').click();
    status().should('contain.text', 'Locatie ophalen…');
    waitForRequests(1);
    answer(0, { place: PLACE });
    status().should('contain.text', 'Locatie toegevoegd');
    post();
    cy.wait('@save').its('request.body').should('include', PLACE);
    waitForRequests(1);
    status().should('not.exist');
  });

  it('AC3: na "Verwijder locatie" blijft de foto en gaat er geen locatie mee', () => {
    openToevoegen('granted');
    choosePhoto();
    waitForRequests(1);
    answer(0, { place: PLACE });
    isTouchFriendly('location-remove', 'Verwijder locatie');
    cy.get('[data-testid="location-remove"]').click();
    status().should('contain.text', 'Geen locatie bij deze foto.');
    cy.get('[data-testid="photo-preview"]').should('exist');
    post();
    expectSavedWithoutLocation();
  });

  it('AC4: zonder foto geen locatie, ook niet als ze te laat binnenkomt', () => {
    openToevoegen('granted');
    choosePhoto();
    waitForRequests(1);
    cy.get('[data-testid="photo-remove"]').click();
    status().should('not.exist');
    answer(0, { place: PLACE });
    status().should('not.exist');
    post();
    cy.wait('@save').its('request.body').should('not.have.any.keys', 'photo_url', 'latitude', 'longitude');
  });

  it('AC4: bij een nieuwe foto telt alleen de nieuwe locatie', () => {
    openToevoegen('granted');
    choosePhoto();
    waitForRequests(1);
    choosePhoto(800);
    waitForRequests(2);
    answer(0, { place: { latitude: 1, longitude: 1 } });
    status().should('contain.text', 'Locatie ophalen…');
    answer(1, { place: PLACE });
    status().should('contain.text', 'Locatie toegevoegd');
    post();
    cy.wait('@save').its('request.body').should('include', PLACE);
  });

  [
    { name: 'weigering', errorCode: DENIED, text: 'Geen toegang tot je locatie.' },
    { name: 'een time-out', errorCode: TIMEOUT, text: 'We vinden je locatie niet.' },
  ].forEach(({ name, errorCode, text }) => {
    it(`AC5: bij ${name} blijft de foto en lukt posten zonder locatie`, () => {
      openToevoegen('prompt');
      choosePhoto();
      cy.get('[data-testid="location-add"]').click();
      waitForRequests(1);
      answer(0, { errorCode });
      status().should('contain.text', text);
      cy.get('[data-testid="photo-preview"]').should('exist');
      post();
      expectSavedWithoutLocation();
      cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    });
  });

  it('K1: posten wacht niet op een locatie die nog opgehaald wordt', () => {
    openToevoegen('granted');
    choosePhoto();
    status().should('contain.text', 'Locatie ophalen…');
    post();
    expectSavedWithoutLocation();
  });

  it('N12: tijdens het posten kan je geen groep meer aan- of uitvinken', () => {
    openToevoegen('granted');
    choosePhoto();
    waitForRequests(1);
    answer(0, { place: PLACE });
    cy.intercept('POST', '**/storage/v1/object/photos/**', { body: { Id: 'x', Key: 'photos/x' }, delay: 2000 });
    const chip = () => cy.get(`[data-testid="group-chip-${FAKE_GROUPS[0].id}"]`);
    chip().should('have.attr', 'aria-checked', 'true').and('not.have.attr', 'aria-disabled');
    post();
    chip().should('have.attr', 'aria-disabled', 'true');
    chip().click({ force: true });
    chip().should('have.attr', 'aria-checked', 'true');
    cy.wait('@share')
      .its('request.body')
      .should('deep.equal', FAKE_GROUPS.map((group) => ({ rating_id: 'nieuw', group_id: group.id })));
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    // Na het posten staat Home open (Story_019).
    cy.get('[data-testid="tab-toevoegen"]').click();
    chip().should('not.have.attr', 'aria-disabled');
    chip().click();
    chip().should('have.attr', 'aria-checked', 'false');
  });

  it('AC6, AC7, AC9: de lijsten tonen de plaatsnaam en de kaartknop, en een oude rating zoals voorheen', () => {
    openToevoegen('granted');
    const rows = [
      { review: 'met naam', ...PLACE, location_label: 'Leuven' },
      { review: 'zonder naam', latitude: -33.5, longitude: -70.25, location_label: null },
      { review: 'oud', latitude: null, longitude: null, location_label: null },
    ].map((row, index) => ({
      id: row.review,
      user_id: USER_ID,
      beer_id: 'bier',
      score: 5 - index,
      created_at: '2026-01-01T12:00:00Z',
      beer: BEER,
      author: { username: 'test' },
      rating_shares: [{ group_id: 'groep-a' }],
      ...row,
    }));
    cy.intercept('GET', '**/rest/v1/ratings*', { body: rows });

    [
      ['tab-mijn-ratings', 'rating-card'],
      ['tab-index', 'feed-card'],
    ].forEach(([tab, card]) => {
      const cardWith = (review: string) => cy.contains(`[data-testid="${card}"]`, review);
      cy.get(`[data-testid="${tab}"]`).click();
      cy.get(`[data-testid="${card}"]`).should('have.length', 3);
      cardWith('met naam').should('contain.text', 'Leuven');
      cardWith('oud').find(`[data-testid="${card}-location"]`).should('not.exist');
      cardWith('zonder naam').find(`[data-testid="${card}-location"]`).should('contain.text', 'Locatie');
      cardWith('zonder naam')
        .find(`[data-testid="${card}-location-open"]`)
        .should('have.attr', 'role', 'link')
        .invoke('outerHeight')
        .should('be.gte', 48);
      cardWith('zonder naam').find(`[data-testid="${card}-location-open"]`).click();
      cy.get('@open').should('have.been.calledWithMatch', 'query=-33.5,-70.25');
      cardWith('met naam').find(`[data-testid="${card}-location"]`).scrollIntoView();
      cy.screenshot(`locatie-${card}`, { capture: 'viewport' });
    });
  });
});

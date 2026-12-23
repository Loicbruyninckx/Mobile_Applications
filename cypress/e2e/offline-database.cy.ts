import { envValue } from '../support/env';
import { choosePhoto } from '../support/photo';
import { OFFLINE_REVIEW, TEST_BEER_NAME, type TestContext } from '../support/testData';

const PLACE = { latitude: 50.8798, longitude: 4.7005 };
/** Langer dan de extra controle van de app na een wijziging (2 seconden). */
const AFTER_RECHECK_MS = 3000;

/** Doet hetzelfde als "Offline" in de Chrome DevTools: de browser zelf heeft dan geen verbinding meer. */
function setOffline(offline: boolean) {
  const send = (command: string, params?: object) =>
    cy.then(() => Cypress.automation('remote:debugger:protocol', { command, params }));
  send('Network.enable');
  send('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  cy.window().its('navigator.onLine').should('equal', !offline);
}

const banner = () => cy.get('[data-testid="offline-banner"]');

/**
 * Test posten zonder internet met de echte Supabase en een browser die echt offline staat (Story_007).
 * Alleen de plek van de browser is nagebootst. De rating en de foto van test1 worden achteraf verwijderd.
 */
describe('Posten zonder internet (Story_007, echte database)', () => {
  let context: TestContext;

  before(() => {
    cy.task('deletePhotoRatings');
    cy.task<TestContext>('getTestContext').then((result) => {
      context = result;
    });
  });

  beforeEach(() => {
    cy.on('window:before:load', (win) => {
      cy.stub(win.navigator.permissions, 'query').resolves({ state: 'granted' });
      cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((onFound: (position: object) => void) =>
        onFound({ coords: PLACE, timestamp: Date.now() }),
      );
    });
    cy.login(envValue('TEST1_EMAIL'), envValue('TEST1_PASSWORD'));
  });

  afterEach(() => setOffline(false));

  after(() => {
    cy.task('deletePhotoRatings');
  });

  const expectPosted = (count: number) =>
    cy.task<unknown[]>('readLocations', { user: 'test1', review: OFFLINE_REVIEW }).should('have.length', count);

  it('AC1, AC2: de balk verschijnt op elke tab en verdwijnt als de verbinding terug is', () => {
    cy.get('[data-testid="home-week"]').should('exist');
    setOffline(true);
    ['mijn-ratings', 'toevoegen', 'groepen', 'profiel', 'index'].forEach((tab) => {
      cy.get(`[data-testid="tab-${tab}"]`).click();
      banner().should('be.visible');
    });
    cy.get('[data-testid="home-week"]').should('exist');
    setOffline(false);
    banner().should('not.exist');
  });

  it('AC4, AC5, AC6: het formulier blijft staan, er gaat niets vanzelf weg, en opnieuw posten bewaart één rating', () => {
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="beer-search"]').type(TEST_BEER_NAME);
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="review-input"]').type(OFFLINE_REVIEW);
    choosePhoto();
    cy.get('[data-testid="location-status"]').should('contain.text', 'Locatie toegevoegd');
    // Alleen delen met Testgroep, zodat geen andere groep van test1 de testrating ziet.
    cy.get('[data-testid^="group-chip-"]').each(($chip) => {
      const wanted = $chip.attr('data-testid') === `group-chip-${context.groupId}`;
      if (($chip.attr('aria-checked') === 'true') !== wanted) cy.wrap($chip).click();
    });

    const expectFormIntact = () => {
      cy.get('[data-testid="beer-selected"]').should('contain.text', TEST_BEER_NAME);
      cy.get('[data-testid="star-4"]').should('have.attr', 'aria-checked', 'true');
      cy.get('[data-testid="photo-preview"]').should('exist');
      cy.get('[data-testid="location-status"]').should('contain.text', 'Locatie toegevoegd');
      cy.get('[data-testid="review-input"]').should('have.value', OFFLINE_REVIEW);
      cy.get(`[data-testid="group-chip-${context.groupId}"]`).should('have.attr', 'aria-checked', 'true');
    };

    setOffline(true);
    banner().should('be.visible');
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Geen internet. Je rating is niet gepost');
    expectFormIntact();

    setOffline(false);
    banner().should('not.exist');
    cy.wait(AFTER_RECHECK_MS);
    expectFormIntact();
    expectPosted(0);

    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    expectPosted(1);
  });
});

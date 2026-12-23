import { envValue } from '../support/env';
import { choosePhoto } from '../support/photo';
import {
  LOCATION_FORM_REVIEW,
  LOCATION_OLD_REVIEW,
  LOCATION_PRIVATE_REVIEW,
  LOCATION_SHARED_REVIEW,
  TEST_BEER_NAME,
  type LocationColumns,
  type TestContext,
} from '../support/testData';

const PLACE = { latitude: 50.8798, longitude: 4.7005 };
const LABELLED = { ...PLACE, location_label: 'Leuven' };

/**
 * Test de locatie met de echte Supabase en de checks van 003_rating_location.sql (Story_005).
 * test1 is de eigenaar. test2 is eerst buitenstaander en daarna groepsgenoot.
 * De plek van de browser is nagebootst. De ratings, de foto's en het lidmaatschap van test2 worden achteraf hersteld.
 */
describe('Wie ziet een locatie? (Story_005, echte database)', () => {
  let context: TestContext;
  let wasMember = false;
  let photoPath = '';

  before(() => {
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task('deletePhotoRatings');
    cy.task('leaveTestgroep');
    cy.task<TestContext>('getTestContext').then((result) => {
      context = result;
      // Alleen een pad, geen bestand: de checks kijken enkel of er een foto bij de rating staat.
      photoPath = `${result.test1Id}/e2e-geen-bestand.jpg`;
    });
  });

  after(() => {
    cy.task('deletePhotoRatings');
    cy.then(() => cy.task(wasMember ? 'joinTestgroep' : 'leaveTestgroep'));
  });

  beforeEach(() => {
    cy.on('window:before:load', (win) => {
      cy.stub(win.navigator.permissions, 'query').resolves({ state: 'granted' });
      cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((onFound: (position: object) => void) =>
        onFound({ coords: PLACE, timestamp: Date.now() }),
      );
      cy.stub(win, 'open').as('open');
    });
  });

  const loginAs = (user: 'TEST1' | 'TEST2') => cy.login(envValue(`${user}_EMAIL`), envValue(`${user}_PASSWORD`));
  const locationsFor = (user: 'test1' | 'test2' | 'anon', review: string) => cy.task('readLocations', { user, review });
  const create = (review: string, columns: LocationColumns, shared: boolean) =>
    cy.task('createLocationRating', { review, columns, shared });

  function showsPlace(card: 'rating-card' | 'feed-card', review: string, name: string) {
    cy.contains(`[data-testid="${card}"]`, review).within(() => {
      cy.get(`[data-testid="${card}-location"]`).should('contain.text', name);
      cy.get(`[data-testid="${card}-location-open"]`).click();
    });
    cy.get('@open').should('have.been.calledWithMatch', `query=${PLACE.latitude},${PLACE.longitude}`);
  }

  it('AC2, AC6, AC7: een foto met locatie posten bewaart de coördinaten en toont ze aan de eigenaar', () => {
    loginAs('TEST1');
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="beer-search"]').type(TEST_BEER_NAME);
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="review-input"]').type(LOCATION_FORM_REVIEW);
    choosePhoto();
    cy.get('[data-testid="location-status"]').should('contain.text', 'Locatie toegevoegd');
    // Alleen delen met Testgroep, zodat geen andere groep van test1 de testrating ziet.
    cy.get('[data-testid^="group-chip-"]').each(($chip) => {
      const wanted = $chip.attr('data-testid') === `group-chip-${context.groupId}`;
      if (($chip.attr('aria-checked') === 'true') !== wanted) cy.wrap($chip).click();
    });
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');

    locationsFor('test1', LOCATION_FORM_REVIEW).should('deep.equal', [{ ...PLACE, location_label: null }]);
    cy.get('[data-testid="tab-mijn-ratings"]').click();
    showsPlace('rating-card', LOCATION_FORM_REVIEW, 'Locatie');
  });

  it('BR-16: een buitenstaander of iemand zonder login krijgt geen rating en geen locatie', () => {
    cy.then(() => create(LOCATION_SHARED_REVIEW, { photo_url: photoPath, ...LABELLED }, true));
    locationsFor('test1', LOCATION_SHARED_REVIEW).should('deep.equal', [LABELLED]);
    locationsFor('test2', LOCATION_SHARED_REVIEW).should('deep.equal', []);
    locationsFor('anon', LOCATION_SHARED_REVIEW).should('deep.equal', []);
  });

  it('AC6: de eigenaar ziet de plaatsnaam in de feed en opent de juiste plek', () => {
    loginAs('TEST1');
    showsPlace('feed-card', LOCATION_SHARED_REVIEW, 'Leuven');
  });

  it('AC6: een groepsgenoot ziet de plaatsnaam in de feed en opent de juiste plek', () => {
    cy.task('joinTestgroep');
    locationsFor('test2', LOCATION_SHARED_REVIEW).should('deep.equal', [LABELLED]);
    loginAs('TEST2');
    showsPlace('feed-card', LOCATION_SHARED_REVIEW, 'Leuven');
  });

  it('BR-16: een groepsgenoot krijgt geen locatie van een rating die niet gedeeld is', () => {
    cy.task('joinTestgroep');
    cy.then(() => create(LOCATION_PRIVATE_REVIEW, { photo_url: photoPath, ...LABELLED }, false));
    locationsFor('test1', LOCATION_PRIVATE_REVIEW).should('deep.equal', [LABELLED]);
    locationsFor('test2', LOCATION_PRIVATE_REVIEW).should('deep.equal', []);
  });

  it('AC9: een rating zonder locatie staat in de lijst zonder locatieregel', () => {
    create(LOCATION_OLD_REVIEW, {}, false);
    loginAs('TEST1');
    cy.get('[data-testid="tab-mijn-ratings"]').click();
    cy.contains('[data-testid="rating-card"]', LOCATION_OLD_REVIEW)
      .should('be.visible')
      .find('[data-testid="rating-card-location"]')
      .should('not.exist');
  });

  it('AC8: de database weigert ongeldige locaties en aanvaardt de grenswaarden', () => {
    const tryColumns = (columns: LocationColumns) => cy.task<string>('tryLocationColumns', columns);
    cy.then(() => {
      const photo = { photo_url: photoPath };
      const refused: [LocationColumns, string][] = [
        [PLACE, 'ratings_location_needs_photo'],
        [{ ...photo, latitude: 50 }, 'ratings_location_complete'],
        [{ ...photo, longitude: 4 }, 'ratings_location_complete'],
        [{ ...photo, latitude: 90.1, longitude: 4 }, 'ratings_latitude_valid'],
        [{ ...photo, latitude: -90.1, longitude: 4 }, 'ratings_latitude_valid'],
        [{ ...photo, latitude: 50, longitude: 180.1 }, 'ratings_longitude_valid'],
        [{ ...photo, latitude: 50, longitude: -180.1 }, 'ratings_longitude_valid'],
        [{ ...photo, location_label: 'Leuven' }, 'ratings_location_label_valid'],
        [{ ...photo, ...PLACE, location_label: 'x'.repeat(121) }, 'ratings_location_label_valid'],
      ];
      refused.forEach(([columns, check]) => {
        tryColumns(columns).should('match', /^23514 /).and('contain', check);
      });
      const accepted: LocationColumns[] = [
        photo,
        { ...photo, latitude: 90, longitude: 180 },
        { ...photo, latitude: -90, longitude: -180 },
        { ...photo, latitude: 0, longitude: 0 },
        { ...photo, ...PLACE, location_label: 'x'.repeat(120) },
      ];
      accepted.forEach((columns) => tryColumns(columns).should('eq', 'aanvaard'));
    });
  });
});

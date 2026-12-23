import { envValue } from '../support/env';
import { choosePhoto, GPS_MARKER } from '../support/photo';
import {
  PLANTED_PHOTO_REVIEW,
  PRIVATE_PHOTO_REVIEW,
  SHARED_PHOTO_REVIEW,
  TEST_BEER_NAME,
  type TestContext,
} from '../support/testData';

/**
 * Test de foto's met de echte Supabase en de leesregels van 002_photo_privacy.sql (Story_003).
 * test1 is de eigenaar. test2 is eerst buitenstaander, dan groepsgenoot en dan weer buitenstaander.
 * De tests bouwen op elkaar voort. De ratings, de foto's en het lidmaatschap van test2 worden achteraf hersteld.
 */
describe('Wie ziet een foto? (Story_003, echte database)', () => {
  const NO_ACCESS = { signedUrl: false, download: false };
  const FULL_ACCESS = { signedUrl: true, download: true };
  let context: TestContext;
  let wasMember = false;
  let sharedPath = '';

  before(() => {
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task('deletePhotoRatings');
    cy.task('leaveTestgroep');
    cy.task<TestContext>('getTestContext').then((result) => {
      context = result;
    });
  });

  after(() => {
    cy.task('deletePhotoRatings');
    cy.then(() => cy.task(wasMember ? 'joinTestgroep' : 'leaveTestgroep'));
  });

  const loginAs = (user: 'TEST1' | 'TEST2') => cy.login(envValue(`${user}_EMAIL`), envValue(`${user}_PASSWORD`));
  const access = (user: 'test1' | 'test2' | 'anon', path: string) => cy.task('getPhotoAccess', { user, path });

  /** Post als test1 een rating met foto, met alleen de gekozen groep aangevinkt, of zonder groep. */
  function postWithPhoto(review: string, groupId?: string) {
    loginAs('TEST1');
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.get('[data-testid="beer-search"]').type(TEST_BEER_NAME);
    cy.get('[data-testid="beer-result"]').first().click();
    cy.get('[data-testid="star-4"]').click();
    cy.get('[data-testid="review-input"]').type(review);
    choosePhoto();
    cy.get('[data-testid^="group-chip-"]').each(($chip) => {
      const wanted = $chip.attr('data-testid') === `group-chip-${groupId}`;
      if (($chip.attr('aria-checked') === 'true') !== wanted) cy.wrap($chip).click();
    });
    cy.get('[data-testid^="group-chip-"][aria-checked="true"]').should('have.length', groupId === undefined ? 0 : 1);
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
  }

  /** De foto is echt geladen, niet alleen een leeg vak. */
  function photoIsLoaded(card: 'rating-card' | 'feed-card', review: string) {
    cy.contains(`[data-testid="${card}"]`, review)
      .find(`[data-testid="${card}-photo"] img`)
      .should(($image) => {
        expect($image.prop('naturalWidth'), 'breedte van de geladen foto').to.equal(1280);
      });
  }

  it('AC1, AC5: de eigenaar post een foto en ziet ze, en het bewaarde bestand heeft geen gps', () => {
    postWithPhoto(SHARED_PHOTO_REVIEW, context.groupId);
    cy.get('[data-testid="tab-mijn-ratings"]').click();
    photoIsLoaded('rating-card', SHARED_PHOTO_REVIEW);
    cy.get('[data-testid="tab-index"]').click();
    photoIsLoaded('feed-card', SHARED_PHOTO_REVIEW);

    cy.task<string>('getPhotoPath', SHARED_PHOTO_REVIEW).then((path) => {
      sharedPath = path;
      expect(path.startsWith(`${context.test1Id}/`), 'pad in de eigen map').to.equal(true);
      access('test1', path).should('deep.equal', FULL_ACCESS);
      cy.task<string>('readStoredPhoto', path).then((base64) => {
        const file = Cypress.Buffer.from(base64, 'base64');
        expect([file[0], file[1]], 'begin van een JPEG').to.deep.equal([0xff, 0xd8]);
        expect(file.includes(GPS_MARKER), 'gps-gegevens').to.equal(false);
        expect(file.includes('Exif'), 'Exif-blok').to.equal(false);
      });
    });
  });

  it('AC3: een buitenstaander of iemand zonder login krijgt de foto niet, ook niet met het juiste pad', () => {
    access('test2', sharedPath).should('deep.equal', NO_ACCESS);
    access('anon', sharedPath).should('deep.equal', NO_ACCESS);
    loginAs('TEST2');
    cy.get('[data-testid="tab-bar"]').should('be.visible');
    cy.contains(SHARED_PHOTO_REVIEW).should('not.exist');
  });

  it('AC4: het pad van andermans foto in een eigen rating geeft geen toegang', () => {
    cy.task('plantPhotoPath', sharedPath);
    access('test2', sharedPath).should('deep.equal', NO_ACCESS);
    loginAs('TEST2');
    cy.get('[data-testid="tab-mijn-ratings"]').click();
    cy.contains('[data-testid="rating-card"]', PLANTED_PHOTO_REVIEW)
      .should('be.visible')
      .find('[data-testid="rating-card-photo"]')
      .should('not.exist');
  });

  it('BR-10: uploaden in of verwijderen uit de map van een ander lukt niet', () => {
    cy.task('uploadToTest1Folder').should('contain', 'row-level security');
    cy.task('removeAsTest2', sharedPath).should('eq', 0);
    access('test1', sharedPath).should('deep.equal', FULL_ACCESS);
  });

  it('AC1: een groepsgenoot ziet de foto in de feed, en niet meer na het verlaten van de groep', () => {
    cy.task('joinTestgroep');
    access('test2', sharedPath).should('deep.equal', FULL_ACCESS);
    loginAs('TEST2');
    photoIsLoaded('feed-card', SHARED_PHOTO_REVIEW);

    cy.task('removeAsTest2', sharedPath).should('eq', 0);
    access('test1', sharedPath).should('deep.equal', FULL_ACCESS);

    cy.task('leaveTestgroep');
    access('test2', sharedPath).should('deep.equal', NO_ACCESS);
  });

  it('BR-09: een foto bij een rating zonder groep ziet alleen de eigenaar', () => {
    cy.task('joinTestgroep');
    postWithPhoto(PRIVATE_PHOTO_REVIEW);
    cy.task<string>('getPhotoPath', PRIVATE_PHOTO_REVIEW).then((path) => {
      access('test1', path).should('deep.equal', FULL_ACCESS);
      access('test2', path).should('deep.equal', NO_ACCESS);
    });
  });
});

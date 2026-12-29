import nl from '../../src/i18n/nl.json';
import { envValue } from '../support/env';
import { FEED_REVIEW, LOCATION_PRIVATE_REVIEW, TEST_BEER_NAME } from '../support/testData';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const loginAs = (user: 'TEST1' | 'TEST2') => cy.login(envValue(`${user}_EMAIL`), envValue(`${user}_PASSWORD`));

/**
 * Wie opent een rating? Met de echte Supabase en haar leesregels (Story_023 BR-79 en BR-80, Story_024 AC3).
 * test1 is de auteur. test2 is eerst buitenstaander en dan groepsgenoot. Zijn lidmaatschap wordt achteraf hersteld.
 */
describe('Een rating en een topper openen met de echte Supabase', () => {
  let wasMember = false;
  let sharedId = '';
  let privatePath = '';
  let beerPath = '';

  before(() => {
    cy.task('forgetSessions');
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task('deleteE2eRatings');
    cy.task('deletePhotoRatings');
    cy.task('leaveTestgroep');
    cy.task<string>('createFeedRating').then((id) => {
      sharedId = id;
    });
    cy.task('createLocationRating', { review: LOCATION_PRIVATE_REVIEW, columns: {}, shared: false });
  });

  after(() => {
    cy.task('deleteE2eRatings');
    cy.task('deletePhotoRatings');
    cy.then(() => cy.task(wasMember ? 'joinTestgroep' : 'leaveTestgroep'));
  });

  const expectMissing = (path: string) => {
    // Het antwoord van de database zelf is leeg, niet alleen het scherm.
    cy.intercept('GET', /\/ratings\?(.*&)?id=eq\./).as('detail');
    cy.visit(path);
    get('detail-missing').should('contain.text', nl.detail.notFound);
    cy.wait('@detail').its('response.body').should('deep.equal', []);
    get('detail-beer-name').should('not.exist');
    cy.get('body').should('not.contain.text', FEED_REVIEW).and('not.contain.text', LOCATION_PRIVATE_REVIEW);
  };

  const expectOnTopBeerList = (isListed: boolean) => {
    cy.intercept('GET', '**/rest/v1/ratings*beer_id=eq.*').as('beerRatings');
    cy.visit(beerPath);
    get('topbeer-name').should('have.text', TEST_BEER_NAME);
    if (isListed) {
      cy.contains('[data-testid="topbeer-feed"] [data-testid="feed-card"]', FEED_REVIEW).should('exist');
      cy.wait('@beerRatings').its('response.statusCode').should('equal', 200);
    } else {
      cy.contains('[data-testid="topbeer-feed"]', nl.topBeer.noneText).should('be.visible');
    }
  };

  it('de auteur opent zijn gedeelde en zijn niet gedeelde rating, en staat in de lijst van het bier', () => {
    cy.intercept('GET', /\/ratings\?(.*&)?id=eq\./).as('detail');
    loginAs('TEST1');
    get('tab-mijn-ratings').click();
    cy.contains('[data-testid="rating-card"]', LOCATION_PRIVATE_REVIEW).find('[data-testid="rating-card-open"]').click();
    get('detail-review').should('contain.text', LOCATION_PRIVATE_REVIEW);
    cy.location('pathname').then((path) => {
      privatePath = path;
    });

    cy.visit(`/details/${sharedId}`);
    get('detail-review').should('contain.text', FEED_REVIEW);
    get('detail-beer-name').should('have.text', TEST_BEER_NAME);
    get('detail-author').should('contain.text', nl.common.you);
    cy.get<{ response?: { body: { beer_id: string }[] } }[]>('@detail.all').then((calls) => {
      beerPath = `/topbier/${calls[calls.length - 1].response?.body[0].beer_id}`;
    });
    cy.then(() => expectOnTopBeerList(true));
  });

  it('BR-79, BR-80: een buitenstaander krijgt "Rating niet gevonden", en ziet niemand bij het bier', () => {
    loginAs('TEST2');
    expectMissing(`/details/${sharedId}`);
    expectMissing(privatePath);
    expectOnTopBeerList(false);
  });

  it('een groepsgenoot opent de gedeelde rating, maar niet de andere', () => {
    cy.task('joinTestgroep');
    loginAs('TEST2');
    cy.visit(`/details/${sharedId}`);
    get('detail-review').should('contain.text', FEED_REVIEW);
    get('detail-author').should('not.contain.text', nl.common.you);
    expectOnTopBeerList(true);
    expectMissing(privatePath);
  });
});

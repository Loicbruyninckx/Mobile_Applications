import { envValue } from '../support/env';
import { FEED_REVIEW, TEST_CAFE_NAME } from '../support/testData';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/** Aanvaardt de echte database de vraag naar het volgende stuk? De nagebootste tests bewijzen dat niet (Story_022, BR-77). */
describe('De cursor van de feed met de echte Supabase', () => {
  before(() => {
    cy.task('forgetSessions');
    cy.task('deleteE2eRatings');
    cy.task('createFeedRating');
  });

  after(() => {
    cy.task('deleteE2eRatings');
  });

  it('"Meer laden" begint na de laatste rating, met haar tijd tot op de microseconde', () => {
    // De testgroep heeft te weinig ratings voor een tweede stuk. Daarom staat de echte rating hier 21 keer in het eerste stuk.
    cy.intercept({ method: 'GET', url: '**/rest/v1/ratings*', query: { limit: '21' } }, (req) => {
      if (req.query.or !== undefined) return;
      req.continue((res) => {
        const real = res.body.find((row: { review?: string }) => row.review === FEED_REVIEW);
        res.send(Array.from({ length: 21 }, (_, index) => ({ ...real, id: index === 19 ? real.id : `00000000-0000-4000-8000-0000000000${10 + index}` })));
      });
    });
    cy.intercept({ method: 'GET', url: '**/rest/v1/ratings*or=*' }).as('more');
    cy.login(envValue('TEST1_EMAIL'), envValue('TEST1_PASSWORD'));
    get('feed-card').should('have.length', 20);
    get('feed-more').click();
    cy.wait('@more').then(({ request, response }) => {
      expect(String(request.query.or), 'cursor').to.match(/created_at\.lt\."\d{4}-\d\d-\d\dT[\d:.]+\+00:00"/);
      expect(response?.statusCode, 'antwoord van de database').to.equal(200);
      expect(response?.body.map((row: { review?: string }) => row.review), 'de laatste rating komt niet terug').to.not.include(FEED_REVIEW);
    });
    get('feed-more-error').should('not.exist');
  });

  it('Story_021: het caféscherm leest een echt café, en een fout of onbekend id geeft "Café niet gevonden"', () => {
    let cafeId = '';
    cy.intercept('GET', '**/rest/v1/cafes*', (req) =>
      req.continue((res) => {
        cafeId = res.body.find?.((cafe: { name: string }) => cafe.name === TEST_CAFE_NAME)?.id ?? cafeId;
      }),
    );
    cy.intercept({ method: 'GET', url: '**/rest/v1/ratings*cafe_id=eq.*' }).as('cafeRatings');
    cy.login(envValue('TEST1_EMAIL'), envValue('TEST1_PASSWORD'));
    get('tab-toevoegen').click();
    get('cafe-search').type(TEST_CAFE_NAME);
    get('cafe-result').contains(TEST_CAFE_NAME).should('be.visible');
    cy.then(() => {
      expect(cafeId, 'id van het café').to.match(/^[0-9a-f-]{36}$/);
      cy.visit(`/cafe/${cafeId}`);
    });
    get('cafe-name').should('have.text', TEST_CAFE_NAME);
    get('feed-error').should('not.exist');
    // Eén vraag voor alle scores en één voor de lijst. De database aanvaardt ze allebei.
    [1, 2].forEach(() => cy.wait('@cafeRatings').its('response.statusCode').should('equal', 200));

    ['geen-uuid', '00000000-0000-4000-8000-00000000dead'].forEach((id) => {
      cy.visit(`/cafe/${id}`);
      get('cafe-missing').should('be.visible');
    });
  });
});

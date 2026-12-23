import { envValue } from '../support/env';
import { NEW_BEER_REVIEW, TEST_BEER_NAME } from '../support/testData';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/**
 * Post een rating met een nieuw bier in de echte Supabase.
 *
 * Niemand mag een bier verwijderen (geen regel daarvoor in 001_init.sql). Een echt nieuw bier zou dus voor altijd in de
 * zoeklijst van elke gebruiker staan. Daarom antwoordt de test zelf op het toevoegen van het bier, met het id van Testbier.
 * De rating is wel echt, en wordt opgeruimd. Dat de database het bier zelf aanvaardt, bewijst deze test niet.
 */
describe('Rating met een nieuw bier', () => {
  const beerName = `E2E-bier ${Date.now()}`;
  let testBeerId = '';

  before(() => {
    cy.task('forgetSessions');
    cy.task('deleteE2eRatings');
    cy.task<string>('getTestBeer').then((id) => {
      testBeerId = id;
    });
  });

  after(() => {
    cy.task('deleteE2eRatings');
  });

  it('een onbekend bier toevoegen en raten verschijnt in Mijn ratings', () => {
    cy.intercept('POST', '**/rest/v1/beers*', (req) =>
      req.reply({ statusCode: 201, body: { ...req.body, id: testBeerId, created_at: '2026-01-01T12:00:00Z' } }),
    ).as('newBeer');
    cy.intercept('POST', '**/rest/v1/ratings*').as('newRating');

    cy.login(envValue('TEST1_EMAIL'), envValue('TEST1_PASSWORD'));
    get('tab-toevoegen').click();
    get('beer-search').type(beerName);
    get('beer-add').should('contain.text', beerName);
    get('beer-result').should('not.exist');
    get('beer-add').click();
    get('new-beer-name').should('have.value', beerName);
    get('new-beer-brewery').type('E2E-brouwerij');
    get('new-beer-style').type('Tripel');
    get('new-beer-abv').type('8,5');
    get('new-beer-confirm').click();
    get('beer-selected').should('contain.text', beerName).and('contain.text', 'E2E-brouwerij · Tripel · 8,5%');

    get('star-3').click();
    get('review-input').type(NEW_BEER_REVIEW);
    get('save-rating-button').click();
    get('rating-toast').should('be.visible').and('contain.text', 'opgeslagen');

    cy.wait('@newBeer')
      .its('request.body')
      .should('deep.equal', { name: beerName, brewery: 'E2E-brouwerij', style: 'Tripel', abv: 8.5 });
    cy.wait('@newRating').then(({ request, response }) => {
      expect(request.body).to.include({ beer_id: testBeerId, score: 3, review: NEW_BEER_REVIEW });
      expect(response?.statusCode, 'antwoord van de echte database').to.equal(201);
    });

    get('tab-mijn-ratings').click();
    cy.contains('[data-testid="rating-card"]', NEW_BEER_REVIEW).within(() => {
      cy.get('[data-testid="rating-card-beer-name"]').should('contain.text', TEST_BEER_NAME);
      cy.get('[data-testid="rating-card-stars"]').should('have.attr', 'aria-label', '3 van 5 sterren');
    });
    cy.task<number>('countBeers', beerName).should('equal', 0);
  });
});

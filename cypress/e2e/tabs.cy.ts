import { envValue } from '../support/env';
import { FEED_REVIEW, TEST_BEER_NAME, type StoredUsername, type TestContext } from '../support/testData';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/** Opent elke tab met de echte Supabase, als test1 met één testrating in Testgroep. */
describe('Elke tab laadt', () => {
  let context: TestContext;
  let stored: StoredUsername;

  before(() => {
    cy.task('forgetSessions');
    cy.task('deleteE2eRatings');
    cy.task('createFeedRating');
    cy.task<TestContext>('getTestContext').then((result) => {
      context = result;
    });
    cy.task<StoredUsername>('readUsername', 'test1').then((result) => {
      stored = result;
    });
  });

  after(() => {
    cy.task('deleteE2eRatings');
  });

  beforeEach(() => {
    cy.login(envValue('TEST1_EMAIL'), envValue('TEST1_PASSWORD'));
  });

  function openTab(name: string, path: string) {
    get(`tab-${name}`).click();
    cy.location('pathname').should('equal', path);
    get(`tab-${name}`).should('have.attr', 'aria-selected', 'true');
  }

  it('Home toont de begroeting, de week en de rating in de feed', () => {
    openTab('index', '/');
    get('home-greeting').should('be.visible').and('have.text', `Hey ${stored.profile}`);
    get('home-week').should('be.visible');
    get('home-week-ratings').invoke('text').then(Number).should('be.gte', 1);
    cy.contains('[data-testid="feed-card"]', FEED_REVIEW).scrollIntoView().should('be.visible').and('contain.text', TEST_BEER_NAME);
    get('feed-retry').should('not.exist');
  });

  it('Ratings toont de eigen rating met de score', () => {
    openTab('mijn-ratings', '/mijn-ratings');
    cy.contains('Mijn top').should('be.visible');
    cy.contains('[data-testid="rating-card"]', FEED_REVIEW).scrollIntoView().should('be.visible').within(() => {
      cy.get('[data-testid="rating-card-beer-name"]').should('contain.text', TEST_BEER_NAME);
      cy.get('[data-testid="rating-card-stars"]').should('have.attr', 'aria-label', '5 van 5 sterren');
    });
  });

  it('Bier raten toont het formulier en de groepen om mee te delen', () => {
    openTab('toevoegen', '/toevoegen');
    get('beer-search').should('be.visible');
    get('star-1').should('be.visible');
    get('cafe-search').scrollIntoView().should('be.visible');
    get(`group-chip-${context.groupId}`).scrollIntoView().should('be.visible').and('contain.text', 'Testgroep');
    get('save-rating-button').should('be.visible');
  });

  it('Groepen toont het codeveld en de eigen groep', () => {
    openTab('groepen', '/groepen');
    get('join-code-input').should('be.visible');
    get('new-group-button').should('be.visible');
    get(`group-card-${context.groupId}`).scrollIntoView().should('be.visible').and('contain.text', 'Testgroep');
  });

  it('Profiel toont de naam, het e-mailadres en de knoppen', () => {
    openTab('profiel', '/profiel');
    get('profile-username').should('be.visible').and('have.text', stored.profile);
    cy.contains(envValue('TEST1_EMAIL')).should('be.visible');
    ['username-edit', 'privacy-row', 'logout-button', 'delete-account-button'].forEach((testId) => {
      get(testId).scrollIntoView().should('be.visible');
    });
  });
});

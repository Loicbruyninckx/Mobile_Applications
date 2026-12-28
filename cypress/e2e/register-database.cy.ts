import type { ThrowawayAccount } from '../support/testData';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/**
 * Registreert een uniek wegwerpaccount in de echte Supabase en verwijdert het via de app (Story_009, AC3).
 * Stopt de test halfweg, dan ruimt `afterEach` het account op. Vraagt Supabase e-mailbevestiging, dan faalt de test vooraf.
 */
describe('Registreren en account verwijderen (echte database)', () => {
  const stamp = Date.now();
  const account: ThrowawayAccount = {
    email: `e2e-wegwerp-${stamp}@test.be`,
    password: `Wegwerp-${stamp}-${Cypress._.random(1e9)}`,
    username: `e2e-${stamp}`,
  };

  before(() => {
    cy.task('requireOpenSignup');
  });

  afterEach(() => {
    cy.task('deleteThrowawayAccount', account, { log: false });
  });

  it('een nieuw account is meteen ingelogd, en is na verwijderen echt weg', () => {
    cy.visit('/login');
    cy.waitForHydration();
    get('switch-mode-button').click();
    get('username-input').type(account.username);
    get('email-input').type(account.email);
    get('password-input').type(account.password, { log: false });
    get('consent-checkbox').click();
    get('register-button').click();

    get('home-greeting').should('have.text', `Hey ${account.username}`);
    get('feed-to-groups').should('exist');

    // Story_026: een nieuw account krijgt de uitleg één keer. Supabase bewaart dat naast de gebruikersnaam.
    get('intro-screen').should('be.visible');
    cy.intercept('PUT', '**/auth/v1/user*').as('introSeen');
    get('intro-skip').click();
    cy.wait('@introSeen').its('response.statusCode').should('equal', 200);
    cy.task('readThrowawayMetadata', account, { log: false }).should('include', { seen_intro: true, username: account.username });
    cy.intercept('GET', '**/auth/v1/user*').as('introAsked');
    cy.reload();
    cy.wait('@introAsked');
    get('home-greeting').should('be.visible').and('have.text', `Hey ${account.username}`);
    get('tab-bar').should('be.visible');
    get('intro-screen').should('not.exist');
    cy.task('throwawayAccountExists', account, { log: false }).should('equal', true);

    get('tab-profiel').click();
    get('profile-username').should('have.text', account.username);
    cy.contains(account.email).should('be.visible');
    get('delete-account-button').click();
    get('delete-confirm-input').type('VERWIJDER');
    get('delete-confirm-button').click();

    get('login-button').should('be.visible');
    cy.location('pathname').should('equal', '/login');
    cy.task('throwawayAccountExists', account, { log: false }).should('equal', false);

    cy.visit('/login');
    cy.waitForHydration();
    get('email-input').type(account.email);
    get('password-input').type(account.password, { log: false });
    get('login-button').click();
    get('login-error').should('have.text', 'E-mail of wachtwoord klopt niet.');
  });
});

import { envValue } from '../support/env';
import { E2E_GROUP_NAME, type TestContext } from '../support/testData';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/** Maakt een groep in de echte Supabase. De groep wordt voor en na de test verwijderd. */
describe('Groep maken (echte database)', () => {
  let context: TestContext;

  before(() => {
    cy.task('forgetSessions');
    cy.task('deleteE2eGroups');
    cy.task<TestContext>('getTestContext').then((result) => {
      context = result;
    });
  });

  after(() => {
    cy.task('deleteE2eGroups');
  });

  it('een nieuwe groep toont de code uit de database en een QR-code, en jij bent lid', () => {
    cy.login(envValue('TEST1_EMAIL'), envValue('TEST1_PASSWORD'));
    get('tab-groepen').click();
    get('new-group-button').click();
    get('new-group-name').type(E2E_GROUP_NAME);
    get('create-group-button').click();

    get('group-invite-button').click();
    get('group-qr')
      .scrollIntoView()
      .should('be.visible')
      .and('have.attr', 'aria-label', `QR-code om lid te worden van ${E2E_GROUP_NAME}`)
      .find('svg path')
      .should('exist');
    get('group-members-button').click();
    get(`member-${context.test1Id}`).should('contain.text', '(jij)');
    get('group-members-close').click();

    cy.location('pathname')
      .should('match', /^\/groepen\/[0-9a-f-]{36}$/)
      .then((path) => {
        const groupId = path.replace('/groepen/', '');
        cy.task<string>('getE2eGroupCode', groupId).then((code) => {
          expect(code).to.match(/^[A-Z0-9]{6}$/);
          cy.contains(code.split('').join(' ')).scrollIntoView().should('be.visible');
        });
        get('group-back').click();
        get(`group-card-${groupId}`).scrollIntoView().should('be.visible').and('contain.text', E2E_GROUP_NAME);
      });
  });
});

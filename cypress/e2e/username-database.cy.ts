import { envValue } from '../support/env';
import { FEED_REVIEW, type StoredUsername, type TestContext } from '../support/testData';

const NEW_NAME = 'E2E-naam test1';

/**
 * Test de gebruikersnaam met de echte Supabase: uniek, de lengte en de leesregels van 001_init.sql (Story_008).
 * test1 wijzigt zijn naam, test2 is groepsgenoot en indringer.
 * De namen, de testrating en het lidmaatschap van test2 worden achteraf hersteld.
 */
describe('Gebruikersnaam wijzigen (Story_008, echte database)', () => {
  let context: TestContext;
  let wasMember = false;
  let test1: StoredUsername;
  let test2: StoredUsername;

  before(() => {
    cy.task('forgetSessions');
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task<TestContext>('getTestContext').then((result) => {
      context = result;
    });
    cy.task<StoredUsername>('readUsername', 'test1').then((stored) => {
      test1 = stored;
    });
    cy.task<StoredUsername>('readUsername', 'test2').then((stored) => {
      test2 = stored;
    });
    cy.task('deleteE2eRatings');
    cy.task('createFeedRating');
  });

  const restoreTest1 = () => cy.then(() => cy.task('restoreUsername', { user: 'test1', stored: test1 }));

  afterEach(restoreTest1);

  after(() => {
    cy.task('deleteE2eRatings');
    cy.then(() => cy.task(wasMember ? 'joinTestgroep' : 'leaveTestgroep'));
  });

  const loginAs = (user: 'TEST1' | 'TEST2') => cy.login(envValue(`${user}_EMAIL`), envValue(`${user}_PASSWORD`));
  const shownName = () => cy.get('[data-testid="profile-username"]');
  const storedName = () => cy.task<StoredUsername>('readUsername', 'test1');

  function saveName(name: string) {
    cy.get('[data-testid="username-edit"]').click();
    cy.get('[data-testid="profile-username-input"]').clear().type(name, { parseSpecialCharSequences: false });
    cy.get('[data-testid="username-save"]').click();
  }

  function openProfielAsTest1() {
    loginAs('TEST1');
    cy.get('[data-testid="tab-profiel"]').click();
  }

  it('AC1: de nieuwe naam staat in de database, op Profiel en Home, ook na herladen en zonder verbinding met de database', () => {
    openProfielAsTest1();
    saveName(`  ${NEW_NAME}  `);
    cy.get('[data-testid="profile-toast"]').should('contain.text', 'Je gebruikersnaam is aangepast.');
    shownName().should('have.text', NEW_NAME);
    storedName().should('deep.equal', { profile: NEW_NAME, metadata: NEW_NAME });

    cy.get('[data-testid="tab-index"]').click();
    cy.contains(`Hey ${NEW_NAME}`).should('be.visible');
    cy.reload();
    cy.contains(`Hey ${NEW_NAME}`).should('be.visible');

    // Zoals een start zonder internet: de naam komt dan uit de bewaarde sessie.
    cy.intercept('**/rest/v1/**', { forceNetworkError: true });
    cy.reload();
    cy.get('[data-testid="tab-profiel"]').click();
    shownName().should('have.text', NEW_NAME);
  });

  it('AC1: wijzigen en daarna terugzetten via de app geeft weer precies de oude naam', () => {
    openProfielAsTest1();
    saveName(NEW_NAME);
    shownName().should('have.text', NEW_NAME);
    storedName().its('profile').should('equal', NEW_NAME);

    saveName(test1.profile);
    shownName().should('have.text', test1.profile);
    storedName().should('deep.equal', { profile: test1.profile, metadata: test1.profile });
    cy.get('[data-testid="tab-index"]').click();
    cy.get('[data-testid="home-greeting"]').should('have.text', `Hey ${test1.profile}`);
  });

  it('AC2: een groepsgenoot ziet de nieuwe naam in de feed en bij de leden', () => {
    cy.task('joinTestgroep');
    cy.task('tryOwnUsername', NEW_NAME).should('equal', 'aanvaard');
    loginAs('TEST2');
    cy.contains('[data-testid="feed-card"]', FEED_REVIEW).should('contain.text', NEW_NAME);
    cy.get('[data-testid="tab-groepen"]').click();
    cy.get(`[data-testid="group-card-${context.groupId}"]`).click();
    cy.get('[data-testid="group-members-button"]').click();
    cy.get(`[data-testid="member-${context.test1Id}"]`).should('contain.text', NEW_NAME);
  });

  it('AC4: de naam van een ander met andere hoofdletters is bezet, en de oude naam blijft', () => {
    const upper = test2.profile.toUpperCase();
    const otherCase = upper !== test2.profile ? upper : test2.profile.toLowerCase();
    expect(otherCase, 'zelfde naam met andere hoofdletters').to.not.equal(test2.profile);
    openProfielAsTest1();
    saveName(otherCase);
    cy.contains('Deze gebruikersnaam is al in gebruik.').should('be.visible');
    shownName().should('have.text', test1.profile);
    storedName().should('deep.equal', test1);
  });

  it('BR-28: alleen de hoofdletters van je eigen naam wijzigen lukt', () => {
    const upper = test1.profile.toUpperCase();
    const otherCase = upper !== test1.profile ? upper : test1.profile.toLowerCase();
    expect(otherCase, 'zelfde naam met andere hoofdletters').to.not.equal(test1.profile);
    openProfielAsTest1();
    saveName(otherCase);
    shownName().should('have.text', otherCase);
    storedName().its('profile').should('equal', otherCase);
  });

  it('BR-27: de database aanvaardt 3 en 30 tekens, en weigert 2 en 31', () => {
    const tryName = (name: string) => cy.task<string>('tryOwnUsername', name);
    tryName('~1~').should('equal', 'aanvaard');
    tryName('E2E-naam-'.padEnd(30, 'x')).should('equal', 'aanvaard');
    tryName('~1').should('equal', '23514');
    tryName('E2E-naam-'.padEnd(31, 'x')).should('equal', '23514');
  });

  it('AC6: een ander kan de naam van test1 niet wijzigen, ook niet als groepsgenoot of zonder login', () => {
    const expectUnchanged = (user: 'test2' | 'anon') => {
      cy.task<number>('renameTest1As', user).should('equal', 0);
      storedName().should('deep.equal', test1);
    };
    cy.task('leaveTestgroep');
    cy.then(() => expectUnchanged('test2'));
    cy.task('joinTestgroep');
    cy.then(() => expectUnchanged('test2'));
    cy.then(() => expectUnchanged('anon'));
  });
});

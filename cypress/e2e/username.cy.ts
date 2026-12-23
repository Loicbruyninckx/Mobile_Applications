import { stubBackend } from '../support/fakeBackend';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const LENGTH_ERROR = 'Je gebruikersnaam moet 3 tot 30 tekens lang zijn.';

/** De naam in de nagebootste database. */
let storedName = 'test';

/** Bootst `profiles` na: bewaart een naam, of weigert met de foutcode van de database. */
function stubProfile(errorCode?: string) {
  cy.intercept('GET', '**/rest/v1/profiles*', (req) => req.reply([{ username: storedName }]));
  cy.intercept('PATCH', '**/rest/v1/profiles*', (req) => {
    if (errorCode !== undefined) {
      req.reply({ statusCode: 409, body: { code: errorCode, message: 'fout' } });
      return;
    }
    storedName = req.body.username;
    req.reply({ username: storedName });
  }).as('update');
}

function openProfiel() {
  storedName = 'test';
  stubBackend();
  stubProfile();
  cy.viewport(360, 740);
  cy.visit('/login');
  cy.waitForHydration();
  cy.get('[data-testid="email-input"]').type('test@voorbeeld.be');
  cy.get('[data-testid="password-input"]').type('wachtwoord');
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="tab-profiel"]').click();
}

const input = () => cy.get('[data-testid="profile-username-input"]');
const name = () => cy.get('[data-testid="profile-username"]');
const save = () => cy.get('[data-testid="username-save"]').click();
const typeName = (text: string) => input().clear().type(text);

describe('Gebruikersnaam wijzigen (Story_008)', () => {
  beforeEach(() => {
    openProfiel();
    cy.get('[data-testid="username-edit"]').should('have.attr', 'aria-label', 'Wijzig gebruikersnaam').click();
    cy.get('[data-testid="username-edit"]').should('not.exist');
    input().should('have.value', 'test');
  });

  it('AC1: Profiel en Home tonen meteen de nieuwe naam, ook na herladen', () => {
    typeName('  Nieuwe Naam  ');
    save();
    cy.get('[data-testid="profile-toast"]').should('have.text', 'Je gebruikersnaam is aangepast.');
    input().should('not.exist');
    name().should('have.text', 'Nieuwe Naam');
    cy.wait('@update').then(({ request }) => {
      expect(request.body).to.deep.equal({ username: 'Nieuwe Naam' });
      expect(request.query.id).to.equal(`eq.${USER_ID}`);
    });
    cy.get('[data-testid="tab-index"]').click();
    cy.contains('Hey Nieuwe Naam').should('be.visible');
    cy.reload();
    cy.contains('Hey Nieuwe Naam').should('be.visible');
  });

  it('AC3: te kort, te lang of alleen spaties geeft een melding en verandert niets', () => {
    ['ab', 'a'.repeat(31), '   '].forEach((text) => {
      typeName(text);
      save();
      cy.contains(LENGTH_ERROR).should('be.visible').and('have.attr', 'aria-live', 'polite');
      input().should('have.value', text);
      name().should('have.text', 'test');
    });
    cy.get('@update.all').should('have.length', 0);
  });

  it('AC4: een bezette naam geeft een melding, en daarna lukt een andere naam', () => {
    stubProfile('23505');
    typeName('BEZET');
    save();
    cy.contains('Deze gebruikersnaam is al in gebruik.').should('be.visible');
    input().should('have.value', 'BEZET');
    name().should('have.text', 'test');
    stubProfile();
    typeName('Vrij');
    save();
    name().should('have.text', 'Vrij');
  });

  it('AC5: annuleren verandert niets en wist wat je typte', () => {
    typeName('Toch niet');
    cy.get('[data-testid="username-cancel"]').click();
    name().should('have.text', 'test');
    cy.get('@update.all').should('have.length', 0);
    cy.get('[data-testid="username-edit"]').click();
    input().should('have.value', 'test');
  });

  it('zonder internet volgt een melding en blijft de ingetypte naam staan', () => {
    cy.intercept('PATCH', '**/rest/v1/profiles*', { forceNetworkError: true });
    typeName('Loic');
    save();
    cy.contains('Je gebruikersnaam kon niet aangepast worden. Controleer je internet en probeer opnieuw.').should('be.visible');
    input().should('have.value', 'Loic');
    name().should('have.text', 'test');
  });
});

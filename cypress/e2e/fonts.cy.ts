import { stubBackend } from '../support/fakeBackend';

const FONT_FILES = /\.ttf/;

/** Op web wacht de app niet op de lettertypes. Het laadscherm op Android test je op een gsm. */
describe('Lettertypes (Story_002)', () => {
  beforeEach(() => stubBackend());

  it('laadt Inter, Space Grotesk en de iconen vooraf', () => {
    cy.visit('/login');
    cy.document().should((doc) => {
      const loaded = Array.from(doc.fonts)
        .filter((font) => font.status === 'loaded')
        .map((font) => font.family.replace(/"/g, ''));
      expect(loaded).to.include.members(['Inter_400Regular', 'SpaceGrotesk_700Bold', 'ionicons']);
    });
  });

  it('toont de app ook als geen enkel lettertype laadt', () => {
    cy.intercept(FONT_FILES, { statusCode: 404 }).as('font');
    cy.visit('/login');
    cy.wait('@font');
    cy.get('[data-testid="login-button"]').should('be.visible');
  });

  [
    { name: 'mislukken', reply: { statusCode: 404 }, message: 'De lettertypes konden niet geladen worden.' },
    { name: 'langer dan 5 seconden duren', reply: { statusCode: 404, delay: 8000 }, message: 'De lettertypes zijn na 5 seconden nog niet geladen.' },
  ].forEach(({ name, reply, message }) => {
    it(`schrijft een melding in de console als de lettertypes ${name} (punt 2)`, () => {
      // Het icoon laadt zijn lettertype zelf nog eens en vangt die fout niet op (T3). Dat test je hier niet.
      cy.on('uncaught:exception', () => false);
      cy.intercept(FONT_FILES, reply);
      cy.visit('/login', { onBeforeLoad: (win) => cy.stub(win.console, 'error').as('consoleError') });
      cy.get('@consoleError').should('have.been.calledWithMatch', message);
      cy.get('[data-testid="login-button"]').should('be.visible');
    });
  });

  it('schrijft geen melding in de console als de lettertypes laden', () => {
    cy.visit('/login', { onBeforeLoad: (win) => cy.stub(win.console, 'error').as('consoleError') });
    cy.wait(6000);
    cy.get('@consoleError').should('not.have.been.calledWithMatch', 'De lettertypes');
  });
});

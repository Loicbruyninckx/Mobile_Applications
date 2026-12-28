import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';

const [ALFA] = FAKE_GROUPS;

/** Scannen bestaat niet op web. Deze test bewaakt de QR-code en dat web verder gelijk blijft. Scannen test je op een gsm. */
describe('Groep joinen met een QR-code, op web (Story_006)', () => {
  beforeEach(() => {
    stubBackend();
    cy.viewport(360, 740);
    cy.visit('/login');
    cy.waitForHydration();
    cy.get('[data-testid="email-input"]').type('test@voorbeeld.be');
    cy.get('[data-testid="password-input"]').type('wachtwoord');
    cy.get('[data-testid="login-button"]').click();
    cy.get('[data-testid="tab-groepen"]').click();
    cy.get('[data-testid="group-list"]').should('be.visible');
  });

  it('AC1: het groepsdetail toont een QR-code van 240 breed, met een label', () => {
    cy.get(`[data-testid="group-card-${ALFA.id}"]`).click();
    cy.get('[data-testid="group-qr"]')
      .scrollIntoView()
      .should('be.visible')
      .and('have.attr', 'aria-label', `QR-code om lid te worden van ${ALFA.name}`)
      .and('have.css', 'width', '240px')
      .find('svg path')
      .should('exist');
    // Door de feed onder de leden is het scherm langer (Story_022), en schuift de code boven de QR-code uit beeld.
    cy.contains('A B C 2 3 4').scrollIntoView().should('be.visible');
  });

  it('BR-21, BR-22: code intypen blijft, zonder scanknop', () => {
    cy.get('[data-testid="join-code-input"]').should('be.visible');
    cy.get('[data-testid="scan-qr-button"]').should('not.exist');
    cy.contains('Typ hem hier en je zit erin.').should('be.visible');
  });

  it('BR-22: wie de URL van de scanner opent, komt op Groepen', () => {
    cy.visit('/groepen/scan');
    cy.location('pathname').should('eq', '/groepen');
    cy.get('[data-testid="join-code-input"]').should('be.visible');
  });
});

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

  it('AC1: het groepsdetail toont een QR-code van 200 breed, met een label', () => {
    cy.get(`[data-testid="group-card-${ALFA.id}"]`).click();
    cy.get('[data-testid="group-invite-button"]').click();
    cy.get('[data-testid="group-qr"]')
      .scrollIntoView()
      .should('be.visible')
      .and('have.attr', 'aria-label', `QR-code om lid te worden van ${ALFA.name}`)
      .and('have.css', 'width', '200px')
      .find('svg path')
      .should('exist');
    cy.contains('A B C 2 3 4').scrollIntoView().should('be.visible');
  });

  it('Story_028: de uitnodiging klapt open en dicht met de knop naast de titel', () => {
    const invite = () => cy.get('[data-testid="group-invite-button"]');
    const parts = ['group-code', 'copy-code-button', 'group-qr'];

    cy.get(`[data-testid="group-card-${ALFA.id}"]`).click();
    invite().should('have.text', 'Toevoegen').and('have.attr', 'aria-label', 'Vrienden toevoegen').and('have.attr', 'aria-expanded', 'false');
    invite().invoke('outerHeight').should('be.at.least', 48);
    parts.forEach((id) => cy.get(`[data-testid="${id}"]`).should('not.exist'));
    invite().click();
    invite().should('have.text', 'Sluiten').and('have.attr', 'aria-expanded', 'true');
    parts.forEach((id) => cy.get(`[data-testid="${id}"]`).scrollIntoView().should('be.visible'));
    invite().click();
    parts.forEach((id) => cy.get(`[data-testid="${id}"]`).should('not.exist'));
  });

  it('Story_028: een tik op het aantal leden toont de leden in een pop-up, en sluiten kan op drie manieren', () => {
    const popUp = () => cy.get('[data-testid="group-members"]');
    const members = () => cy.get('[data-testid="group-members-button"]');

    cy.get(`[data-testid="group-card-${ALFA.id}"]`).click();
    members().invoke('outerHeight').should('be.at.least', 48);
    popUp().should('not.exist');

    [
      () => cy.get('[data-testid="group-members-close"]').click(),
      // Een echte klik links boven, want de kaart ligt over het midden van de achtergrond.
      () => cy.get('body').click(10, 10),
      // Escape werkt pas als de pop-up helemaal verschenen is, na 300 ms.
      () => cy.wait(500).then(() => cy.get('body').type('{esc}')),
    ].forEach((close) => {
      members().click();
      popUp().should('be.visible').find('[role="heading"]').should('have.text', 'Leden');
      popUp().find('[data-testid^="member-"]').should('exist');
      close();
      popUp().should('not.exist');
    });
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

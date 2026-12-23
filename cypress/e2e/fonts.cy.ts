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
});

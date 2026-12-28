import './commands';

/**
 * Zet de taal in alle tests vast op Nederlands, want ze controleren de Nederlandse teksten (Story_015).
 * Anders volgt de app de taal van de browser. Alleen `language.cy.ts` kiest de taal zelf.
 */
Cypress.on('window:before:load', (win) => {
  if (Cypress.spec.name === 'language.cy.ts') return;
  if (win.localStorage.getItem('bierapp.language') === null) win.localStorage.setItem('bierapp.language', 'nl');
});

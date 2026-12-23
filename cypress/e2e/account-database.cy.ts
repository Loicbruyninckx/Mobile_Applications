/**
 * Test de functie van 004_delete_account.sql in de echte Supabase, zonder login (Story_009, AC9).
 * Verwijdert niets. Het verwijderen zelf wordt alleen met de hand getest, met een nieuw wegwerpaccount.
 */
describe('Account verwijderen (Story_009, echte database)', () => {
  it('AC9: zonder login weigert de database de functie', () => {
    // 42501: geen rechten. PGRST202 betekent dat 004_delete_account.sql nog niet uitgevoerd is.
    cy.task<string>('tryDeleteAccountAsAnon').should('equal', '42501');
  });
});

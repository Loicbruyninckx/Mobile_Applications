/**
 * Test de functie van 004_delete_account.sql in de echte Supabase, zonder login (Story_009, AC9).
 * Verwijdert niets. Het verwijderen zelf staat in register-database.cy.ts, met een eigen wegwerpaccount.
 */
describe('Account verwijderen (Story_009, echte database)', () => {
  it('AC9: zonder login weigert de database de functie', () => {
    // 42501: geen rechten. PGRST202 betekent dat 004_delete_account.sql nog niet uitgevoerd is.
    cy.task<string>('tryDeleteAccountAsAnon').should('equal', '42501');
  });
});

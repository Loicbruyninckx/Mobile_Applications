/**
 * Test de toegangsregels van 001_init.sql in de echte Supabase, los van de schermen.
 * test2 is hier een buitenstaander. Zijn lidmaatschap wordt achteraf hersteld.
 */
describe('Wie mag bij de gegevens? (echte database)', () => {
  let wasMember = false;

  before(() => {
    cy.task('forgetSessions');
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task('deleteE2eRatings');
    cy.task('createFeedRating');
    cy.task('leaveTestgroep');
  });

  after(() => {
    cy.task('deleteE2eRatings');
    cy.then(() => cy.task(wasMember ? 'joinTestgroep' : 'leaveTestgroep'));
  });

  it('zonder login is geen enkele tabel te lezen', () => {
    ['profiles', 'beers', 'cafes', 'groups', 'group_members', 'ratings', 'rating_shares'].forEach((table) => {
      cy.task<number>('countRowsAsAnon', table).should('equal', 0);
    });
  });

  it('een buitenstaander ziet de groep, de leden en wat gedeeld is niet, een lid wel', () => {
    cy.task('readTestgroepAsTest2').should('deep.equal', { groups: 0, members: 0, shares: 0 });
    cy.task('joinTestgroep');
    cy.task<Record<string, number>>('readTestgroepAsTest2').then(({ groups, members, shares }) => {
      expect(groups).to.equal(1);
      expect(members).to.be.gte(2);
      expect(shares).to.be.gte(1);
    });
    cy.task('leaveTestgroep');
  });

  it('een buitenstaander kan zich niet zonder code toevoegen, niet posten als een ander en de groep niet wijzigen', () => {
    cy.task('tryForbiddenWritesAsTest2').should('deep.equal', {
      join: '42501',
      forgedRating: '42501',
      shareToOtherGroup: '42501',
      renameGroup: 'niets gewijzigd',
    });
  });
});

import nl from '../../src/i18n/nl.json';
import { envValue } from '../support/env';
import { get } from '../support/storedPhotos';
import type { TestContext, ThrowawayAccount } from '../support/testData';

/**
 * Likes met de echte Supabase en de regels van 009_likes.sql (Story_025, AC5 en BR-83 tot BR-86).
 * test1 is de auteur. test2 is eerst buitenstaander, dan lid, en dan weer weg. Zijn lidmaatschap wordt achteraf hersteld.
 * De tests met "(009)" slaan zichzelf over zolang het script niet uitgevoerd is. De eerste test loopt altijd.
 */
describe('Likes met de echte Supabase', () => {
  let context: TestContext;
  let has009 = false;
  let wasMember: boolean | undefined;
  let ratingId = '';
  /** `afterEach` verwijdert het als de test halfweg stopt. */
  let throwaway: ThrowawayAccount | undefined;

  before(() => {
    cy.task('forgetSessions');
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task<TestContext>('getTestContext').then((result) => (context = result));
    cy.task('deleteE2eRatings');
    cy.task('leaveTestgroep');
    cy.task<string>('createFeedRating').then((id) => (ratingId = id));
    cy.task<boolean>('isLikesMigrationApplied').then((isApplied) => (has009 = isApplied));
  });

  after(() => {
    cy.task('deleteE2eRatings');
    cy.then(() => {
      if (wasMember !== undefined) cy.task(wasMember ? 'joinTestgroep' : 'leaveTestgroep');
    });
  });

  afterEach(() => {
    if (throwaway !== undefined) cy.task('deleteThrowawayAccount', throwaway, { log: false });
    throwaway = undefined;
  });

  const loginAs = (user: 'TEST1' | 'TEST2') => cy.login(envValue(`${user}_EMAIL`), envValue(`${user}_PASSWORD`));
  const like = (user: 'test1' | 'test2' | 'anon', asUserId?: string) => cy.task('tryLike', { user, ratingId, asUserId });
  const unlike = (user: 'test1' | 'test2' | 'anon', ofUserId: string) => cy.task('tryUnlike', { user, ratingId, ofUserId });
  const likers = (user: 'test1' | 'test2' | 'anon') => cy.task<string[]>('readLikers', { user, ratingId });

  /** Slaat een test over die 009 nodig heeft. De reden staat in de titel, het logboek en de terminal. */
  function requires009(test: Mocha.Context) {
    if (has009) return;
    Cypress.log({ name: 'overgeslagen', message: '009_likes.sql is nog niet uitgevoerd in Supabase' });
    test.skip();
  }

  it('BR-87: de rating en haar auteur laden, met of zonder 009, en er zijn alleen hartjes als het script uitgevoerd is', () => {
    cy.intercept('GET', '**/rest/v1/rating_likes*').as('likes');
    loginAs('TEST1');
    get('home-feed').find('[data-testid="feed-card"]').should('exist');
    cy.visit(`/details/${ratingId}`);
    get('detail-author').should('contain.text', nl.common.you);
    cy.wait('@likes');
    cy.then(() => get('detail-like').should(has009 ? 'exist' : 'not.exist'));
    get('detail-like-error').should('not.exist');
  });

  it('AC5: een buitenstaander en een bezoeker zonder login zien en geven geen likes (009)', function () {
    requires009(this);
    like('test1').should('equal', 'gelukt');
    likers('test1').should('deep.equal', [context.test1Id]);
    (['test2', 'anon'] as const).forEach((user) => {
      like(user).should('equal', '42501');
      likers(user).should('deep.equal', []);
      unlike(user, context.test1Id).should('equal', 0);
    });
    likers('test1').should('deep.equal', [context.test1Id]);
  });

  it('AC1, AC4: een groepsgenoot liket via de app, en de auteur ziet zijn naam (009)', function () {
    requires009(this);
    cy.task('joinTestgroep');
    loginAs('TEST2');
    cy.visit(`/details/${ratingId}`);
    get('detail-like-count').should('have.text', '1');
    cy.intercept('POST', '**/rest/v1/rating_likes*').as('save');
    get('detail-like').click();
    cy.wait('@save').its('response.statusCode').should('equal', 201);
    cy.reload();
    get('detail-like-count').should('have.text', '2').click();
    get(`liker-${context.test2Id}`).should('have.text', nl.common.you);
    likers('test1').should('have.members', [context.test1Id, context.test2Id]);
  });

  it('BR-83, BR-84: geen tweede like, geen like in andermans naam, en andermans like blijft staan (009)', function () {
    requires009(this);
    like('test2').should('equal', '23505');
    unlike('test2', context.test2Id).should('equal', 1);
    like('test2', context.test1Id).should('equal', '42501');
    unlike('test2', context.test1Id).should('equal', 0);
    like('test2').should('equal', 'gelukt');
    likers('test1').should('have.length', 2);
  });

  it('BR-86: wie de groep verlaat, telt nog mee, maar zonder naam (009)', function () {
    requires009(this);
    cy.task('leaveTestgroep');
    likers('test2').should('deep.equal', []);
    unlike('test2', context.test2Id).should('equal', 0);
    loginAs('TEST1');
    cy.visit(`/details/${ratingId}?likers=1`);
    get('detail-like-count').should('have.text', '2');
    get(`liker-${context.test1Id}`).should('have.text', nl.common.you);
    get('detail-likers').find('[data-testid^="liker-"]').should('have.length', 2);
  });

  it('BR-85: met een verwijderd account verdwijnt ook zijn like (009)', function () {
    requires009(this);
    cy.task('requireOpenSignup');
    const stamp = Date.now();
    const account = { email: `e2e-wegwerp-${stamp}@test.be`, password: `Wegwerp-${stamp}-${Cypress._.random(1e9)}`, username: `e2e-${stamp}` };
    cy.then(() => {
      throwaway = account;
    });
    cy.task('likeAsThrowaway', { account, ratingId }, { log: false }).should('equal', 3);
    likers('test1').should('have.length', 3);
    cy.task('deleteThrowawayAccount', account, { log: false }).should('equal', true);
    likers('test1').should('have.length', 2);
  });
});

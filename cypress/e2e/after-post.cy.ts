import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite } from '../support/display';
import { stubBackend } from '../support/fakeBackend';
import { BETA, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';
const REVIEW = 'Net gepost';
const beer = { id: 'bier', name: 'Testbier', created_at: CREATED };

/** Een database die een nieuwe rating onthoudt. Zonder rij in `rating_shares` staat ze niet in de feed. */
function stubPosting({ shareStatus = 201 } = {}) {
  const saved: Record<string, unknown>[] = [];
  let isShared = false;
  stubBackend();
  cy.intercept('GET', '**/rest/v1/beers*', { body: [beer] });
  cy.intercept('GET', '**/rest/v1/ratings*', (req) => {
    const isFeed = req.query['rating_shares.group_id'] !== undefined;
    req.reply(isFeed && !isShared ? [] : saved);
  });
  cy.intercept('POST', '**/rest/v1/ratings*', (req) => {
    const row = { ...req.body, id: 'nieuw', user_id: MY_ID, created_at: new Date().toISOString() };
    saved.push({ ...row, beer, author: { username: 'test' }, rating_shares: [{ group_id: 'groep-a' }] });
    req.reply({ statusCode: 201, body: row });
  }).as('save');
  cy.intercept('POST', '**/rest/v1/rating_shares*', (req) => {
    isShared = shareStatus === 201;
    req.reply({ statusCode: shareStatus, body: isShared ? [] : { message: 'fout' } });
  });
}

function fillForm() {
  get('tab-toevoegen').click();
  get('beer-search').type('Testbier');
  get('beer-result').first().click();
  get('star-4').click();
  get('review-input').type(REVIEW);
}

/** Het vak dat scrolt en waarin dit element staat. */
function scrollTopAround(testId: string) {
  return get(testId).then(($element) => {
    const parents = $element.parents().toArray();
    return parents.find((parent) => parent.scrollHeight > parent.clientHeight + 1 && getComputedStyle(parent).overflowY === 'auto')?.scrollTop;
  });
}

const expectEmptyForm = () => {
  get('beer-search').should('be.visible').and('have.value', '');
  get('beer-selected').should('not.exist');
  get('star-4').should('have.attr', 'aria-checked', 'false');
  get('review-input').should('have.value', '');
};

describe('Na het opslaan naar Home (Story_019)', () => {
  it('AC1, AC3, AC5: Home toont de melding en de rating, en het formulier is leeg en staat bovenaan', () => {
    stubPosting();
    openApp();
    // De rating is met Beta niet gedeeld. Ook dan staat ze meteen in de feed, want Home gaat terug naar "Alles".
    get(`feed-filter-${BETA.id}`).click();
    fillForm();
    get('cafe-search').scrollIntoView();
    scrollTopAround('beer-selected').should('be.greaterThan', 0);
    get('save-rating-button').click();

    cy.location('pathname').should('equal', '/');
    get('rating-toast').should('be.visible').and('contain.text', nl.add.saved);
    get('feed-filter-all').should('have.attr', 'aria-checked', 'true');
    get('feed-card').should('have.length', 1).and('contain.text', REVIEW);
    get('rating-toast').should('not.exist');

    get('tab-toevoegen').click();
    expectEmptyForm();
    scrollTopAround('rating-close').should('equal', 0);
    get('tab-index').click();
    get('feed-card').should('be.visible');
    get('rating-toast').should('not.exist');
    cy.get('@save.all').should('have.length', 1);
  });

  it('AC5: wie meteen verder gaat, ziet de melding niet opnieuw, ook niet na herladen', () => {
    stubPosting();
    openApp();
    fillForm();
    get('save-rating-button').click();
    get('rating-toast').should('be.visible');
    get('tab-profiel').click();
    get('tab-index').click();
    get('feed-card').should('exist');
    get('rating-toast').should('not.exist');
    cy.reload();
    get('feed-card').should('exist');
    get('rating-toast').should('not.exist');
  });

  it('AC2: mislukt alleen het delen, dan opent Home met die melding en is het formulier leeg', () => {
    stubPosting({ shareStatus: 500 });
    openApp();
    fillForm();
    get('save-rating-button').click();
    cy.location('pathname').should('equal', '/');
    get('rating-toast').should('be.visible').and('contain.text', nl.errors.shareFailed);
    get('feed-card').should('not.exist');
    get('tab-toevoegen').click();
    expectEmptyForm();
  });

  it('AC4: is de rating niet bewaard, dan blijf je op het formulier met alles erin', () => {
    stubPosting();
    cy.intercept('POST', '**/rest/v1/ratings*', { statusCode: 500, body: { message: 'fout' } });
    openApp();
    fillForm();
    get('save-rating-button').click();
    get('rating-error').should('contain.text', nl.errors.ratingSave);
    cy.location('pathname').should('equal', '/toevoegen');
    get('beer-selected').should('contain.text', 'Testbier');
    get('star-4').should('have.attr', 'aria-checked', 'true');
    get('review-input').should('have.value', REVIEW);
    get('rating-toast').should('not.exist');
  });

  ([['nl', nl, 'white-on-black'], ['fr', fr, 'black-on-white'], ['en', en, 'white-on-black']] as const).forEach(([language, texts, displayMode]) => {
    it(`DoD-9: de melding in ${language} en ${displayMode}`, () => {
      stubPosting();
      openApp({ language, displayMode });
      fillForm();
      get('save-rating-button').click();
      get('rating-toast').should('have.text', texts.add.saved);
      expectOnlyBlackAndWhite();
    });
  });
});

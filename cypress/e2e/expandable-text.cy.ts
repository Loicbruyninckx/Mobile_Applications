import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite } from '../support/display';
import { stubBackend } from '../support/fakeBackend';
import { expectGoodButtons, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';
const LINE = 22;
const LONG = 'Fruitig en fris, met een zachte bittere afdronk die lang blijft hangen. '.repeat(6).trim();
/** Vier woorden, maar vier regels: het aantal tekens telt niet (BR-70). */
const FOUR_LINES = 'een\ntwee\ndrie\nvier';

/** Twee ratings met een lange review, en telkens één met 3 en met 4 korte regels. */
function stubReviews() {
  stubBackend();
  const reviews = [LONG, LONG, 'een\ntwee\ndrie', FOUR_LINES];
  cy.intercept('GET', '**/rest/v1/ratings*', {
    body: reviews.map((review, index) => ({
      id: `rating-${index}`,
      user_id: MY_ID,
      beer_id: `bier-${index}`,
      score: 4,
      review,
      created_at: new Date(Date.now() - (index + 1) * 60 * 60 * 1000).toISOString(),
      beer: { id: `bier-${index}`, name: `Bier ${index}`, created_at: CREATED },
      author: { username: 'test' },
      rating_shares: [{ group_id: 'groep-a' }],
    })),
  });
}

const card = (testId: string, index: number) => get(testId).eq(index);
const review = (testId: string, index: number) => card(testId, index).find(`[data-testid="${testId}-review"]`);
const toggle = (testId: string, index: number) => card(testId, index).find(`[data-testid="${testId}-review-toggle"]`);
const expectLines = (testId: string, index: number, lines: number) =>
  review(testId, index).should(($text) => expect(Math.round($text[0].getBoundingClientRect().height / LINE), 'regels').to.equal(lines));

describe('Lang commentaar inklappen (Story_018)', () => {
  beforeEach(stubReviews);

  ['feed-card', 'rating-card'].forEach((testId) => {
    it(`AC1 tot AC4: ${testId} toont 3 regels, klapt per kaart open en weer dicht`, () => {
      openApp();
      if (testId === 'rating-card') get('tab-mijn-ratings').click();
      cy.location('pathname').then((path) => {
        toggle(testId, 0).scrollIntoView().should('contain.text', nl.common.showMore).and('have.attr', 'aria-expanded', 'false');
        [0, 1, 2, 3].forEach((index) => expectLines(testId, index, 3));
        toggle(testId, 3).should('exist');
        card(testId, 2).find(`[data-testid="${testId}-review-toggle"]`).should('not.exist');
        expectGoodButtons([`${testId}-review-toggle`]);

        toggle(testId, 0).click();
        toggle(testId, 0).should('contain.text', nl.common.showLess).and('have.attr', 'aria-label', nl.common.showLess).and('have.attr', 'aria-expanded', 'true');
        review(testId, 0).should(($text) => expect($text[0].getBoundingClientRect().height / LINE).to.be.greaterThan(5));
        expectLines(testId, 1, 3);
        toggle(testId, 1).should('contain.text', nl.common.showMore);
        cy.location('pathname').should('equal', path);

        toggle(testId, 0).click();
        toggle(testId, 0).should('contain.text', nl.common.showMore);
        expectLines(testId, 0, 3);
      });
    });
  });

  it('BR-70: op een breed scherm past dezelfde review, dus zonder knop', () => {
    openApp();
    toggle('feed-card', 0).should('exist');
    cy.viewport(1800, 900);
    card('feed-card', 0).find('[data-testid="feed-card-review-toggle"]').should('not.exist');
    cy.viewport(360, 740);
    toggle('feed-card', 0).should('exist');
  });

  it('AC3: een korte review toont de knop ook niet even', () => {
    cy.intercept('GET', '**/rest/v1/ratings*', {
      body: [{ id: 'kort', user_id: MY_ID, beer_id: 'bier', score: 4, review: 'Lekker', created_at: new Date().toISOString(), beer: { id: 'bier', name: 'Bier', created_at: CREATED }, rating_shares: [{ group_id: 'groep-a' }] }],
    });
    let toggleSeen = false;
    cy.on('window:before:load', (win) => {
      win.addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => {
          if (win.document.querySelector('[data-testid$="-review-toggle"]') !== null) toggleSeen = true;
        }).observe(win.document.body, { childList: true, subtree: true });
      });
    });
    openApp();
    review('feed-card', 0).should('contain.text', 'Lekker');
    get('tab-mijn-ratings').click();
    review('rating-card', 0).should('contain.text', 'Lekker');
    cy.then(() => expect(toggleSeen, 'knop gezien').to.equal(false));
  });

  ([['nl', nl, 'black-on-white'], ['fr', fr, 'white-on-black'], ['en', en, 'black-on-white']] as const).forEach(([language, texts, displayMode]) => {
    it(`DoD-9: in ${language} en ${displayMode}`, () => {
      openApp({ language, displayMode });
      toggle('feed-card', 0).scrollIntoView().should('contain.text', texts.common.showMore).click();
      toggle('feed-card', 0).should('contain.text', texts.common.showLess);
      expectOnlyBlackAndWhite();
    });
  });
});

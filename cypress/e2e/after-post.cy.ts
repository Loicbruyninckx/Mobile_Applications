import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite } from '../support/display';
import { stubBackend } from '../support/fakeBackend';
import { choosePhoto } from '../support/photo';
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
    // De gekozen periode blijft staan. Een nieuwe rating past in elke periode.
    get('feed-period-day').click();
    fillForm();
    get('cafe-search').scrollIntoView();
    scrollTopAround('beer-selected').should('be.greaterThan', 0);
    get('save-rating-button').click();

    cy.location('pathname').should('equal', '/');
    get('rating-toast').should('be.visible').and('contain.text', nl.add.saved);
    get('feed-period-day').should('have.attr', 'aria-checked', 'true');
    get('feed-card').should('have.length', 1).and('contain.text', REVIEW);
    get('feed-card-review').should('have.text', REVIEW);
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

  it('AC1, AC3: ook het café en de foto zijn weg', () => {
    stubPosting();
    cy.intercept('POST', '**/rest/v1/cafes*', { statusCode: 201, body: { id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED } });
    cy.intercept('GET', '**/rest/v1/cafes*', { body: [{ id: 'kroeg', name: 'De Kroeg', city: 'Leuven', created_at: CREATED }] });
    cy.intercept('POST', '**/storage/v1/object/photos/**', { body: { Id: 'x', Key: 'photos/x' } });
    openApp();
    fillForm();
    choosePhoto();
    get('cafe-search').type('De Kroeg');
    get('cafe-result').first().click();
    get('cafe-selected').should('contain.text', 'De Kroeg');
    get('save-rating-button').click();
    get('rating-toast').should('be.visible');
    cy.get('@save').its('request.body').should('include', { cafe_id: 'kroeg' }).and('have.property', 'photo_url');
    get('tab-toevoegen').click();
    expectEmptyForm();
    get('cafe-search').should('have.value', '');
    get('cafe-selected').should('not.exist');
    get('photo-preview').should('not.exist');
  });

  it('AC5: twee keer posten geeft twee keer een melding, en elke melding verschijnt één keer', () => {
    stubPosting();
    let shown = 0;
    cy.on('window:before:load', (win) => {
      win.addEventListener('DOMContentLoaded', () => {
        let wasThere = false;
        new MutationObserver(() => {
          const isThere = win.document.querySelector('[data-testid="rating-toast"]') !== null;
          if (isThere && !wasThere) shown += 1;
          wasThere = isThere;
        }).observe(win.document.body, { childList: true, subtree: true });
      });
    });
    openApp();
    [1, 2].forEach((count) => {
      fillForm();
      get('save-rating-button').click();
      get('rating-toast').should('be.visible').then(($toast) => {
        const box = $toast[0].getBoundingClientRect();
        expect(box.left, 'links').to.be.at.least(0);
        expect(box.right, 'rechts').to.be.at.most(360);
      });
      get('rating-toast').should('not.exist');
      cy.then(() => expect(shown, `meldingen na ${count} keer posten`).to.equal(count));
      get('feed-card').should('have.length', count);
    });
    get('tab-groepen').click();
    get('tab-index').click();
    cy.wait(1000).then(() => expect(shown, 'meldingen na een volgend bezoek').to.equal(2));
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

  describe('een trage post (review N70)', () => {
    /** Post een rating die pas na 2 seconden bewaard is. */
    const postSlowly = () => {
      cy.intercept({ method: 'POST', url: '**/rest/v1/ratings*', middleware: true }, (req) => {
        req.on('response', (res) => {
          res.setDelay(2000);
        });
      });
      openApp();
      fillForm();
      get('save-rating-button').click();
    };

    it('wie intussen naar een groep gaat, blijft daar en ziet de melding op Home', () => {
      stubPosting();
      postSlowly();
      get('tab-groepen').click();
      get(`group-card-${BETA.id}`).click();
      cy.location('pathname').should('equal', `/groepen/${BETA.id}`);
      cy.wait('@save');
      cy.wait(1000);
      cy.location('pathname').should('equal', `/groepen/${BETA.id}`);
      get('group-members-button').should('exist');
      get('tab-index').click();
      get('rating-toast').should('be.visible').and('contain.text', nl.add.saved);
      get('tab-toevoegen').click();
      expectEmptyForm();
    });

    it('wie intussen uitlogt, krijgt de melding niet bij het volgende inloggen', () => {
      stubPosting();
      cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
      postSlowly();
      get('tab-profiel').click();
      get('logout-button').click();
      get('email-input').should('be.visible');
      cy.wait('@save');
      cy.wait(1000);
      get('email-input').type('ander@voorbeeld.be');
      get('password-input').type('wachtwoord');
      get('login-button').click();
      get('home-week').should('exist');
      cy.wait(500);
      get('rating-toast').should('not.exist');
    });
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

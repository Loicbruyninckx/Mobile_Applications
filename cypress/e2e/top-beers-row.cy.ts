import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite } from '../support/display';
import { stubBackend } from '../support/fakeBackend';
import { expectGoodButtons, get, MY_ID, openApp } from '../support/storedPhotos';

const CREATED = '2026-01-01T12:00:00Z';

/** Elk bier heeft twee ratings en is dus een topper. */
function stubTops(count: number) {
  stubBackend();
  cy.intercept('GET', '**/rest/v1/ratings*', {
    body: Array.from({ length: count * 2 }, (_, index) => ({
      id: `rating-${index}`,
      user_id: MY_ID,
      beer_id: `bier-${Math.floor(index / 2)}`,
      score: 4,
      created_at: new Date(Date.now() - (index + 1) * 60 * 1000).toISOString(),
      beer: { id: `bier-${Math.floor(index / 2)}`, name: `Bier ${Math.floor(index / 2)}`, created_at: CREATED },
      author: { username: 'test' },
      rating_shares: [{ group_id: 'groep-a' }],
    })),
  });
}

/** Wacht tot de kaart voor dit deel zichtbaar is in de rij. */
const expectVisiblePart = (rank: number, min: number, max: number) =>
  get('home-tops-row').should(($row) => {
    const row = $row[0].getBoundingClientRect();
    const card = $row.find(`[data-testid="top-beer-${rank}"]`)[0].getBoundingClientRect();
    const visible = Math.min(card.right, row.right) - Math.max(card.left, row.left);
    expect(visible / card.width, `zichtbaar deel van kaart ${rank}`).to.be.within(min, max);
  });

describe('Zien dat er meer toppers zijn (Story_020)', () => {
  [320, 360, 412, 700].forEach((width) => {
    it(`AC1: op ${width} breed staat er een pijl en is de volgende kaart deels te zien`, () => {
      stubTops(5);
      openApp();
      cy.viewport(width, 740);
      get('home-tops-next').should('be.visible').and('have.attr', 'aria-label', nl.home.topNext);
      expectGoodButtons(['home-tops-next']);
      const full = width === 700 ? 3 : 1;
      expectVisiblePart(full, 0.99, 1);
      expectVisiblePart(full + 1, 0.38, 0.42);
      cy.document().should((doc) => expect(doc.documentElement.scrollWidth, 'de pagina schuift niet opzij').to.be.at.most(width));
    });
  });

  [320, 360, 412].forEach((width) => {
    it(`AC1: ook met de grote letters van zwart-wit is op ${width} breed een deel van de volgende kaart te zien`, () => {
      stubTops(5);
      openApp({ displayMode: 'black-on-white' });
      cy.viewport(width, 740);
      get('home-tops-next').should('be.visible');
      expectVisiblePart(1, 0.99, 1);
      expectVisiblePart(2, 0.1, 0.5);
    });
  });

  it('AC2, AC3: de pijl schuift door tot het einde, verdwijnt daar en komt terug', () => {
    stubTops(3);
    openApp();
    get('home-tops-next').click();
    expectVisiblePart(2, 0.95, 1);
    get('home-tops-next').should('be.visible').click();
    expectVisiblePart(3, 0.99, 1);
    get('home-tops-next').should('not.exist');
    get('home-tops-row').scrollTo('left');
    get('home-tops-next').should('be.visible');
  });

  it('AC4: zelf scrollen werkt, en de pijl schuift door vanaf die plaats', () => {
    stubTops(5);
    openApp();
    get('home-tops-row').scrollTo(230, 0);
    get('home-tops-next').click();
    expectVisiblePart(3, 0.95, 1);
    get('home-tops-row').scrollTo('right');
    get('home-tops-next').should('not.exist');
  });

  it('AC3: past alles, dan is er geen pijl en blijven de kaarten even breed', () => {
    stubTops(1);
    openApp();
    get('top-beer-1').invoke('outerWidth').should('equal', 172);
    get('home-tops-next').should('not.exist');
    stubTops(5);
    cy.viewport(1200, 800);
    get('tab-profiel').click();
    get('tab-index').click();
    get('top-beer-5').invoke('outerWidth').should('equal', 172);
    get('home-tops-next').should('not.exist');
  });

  ([['nl', nl, 'black-on-white'], ['fr', fr, 'white-on-black'], ['en', en, 'black-on-white']] as const).forEach(([language, texts, displayMode]) => {
    it(`DoD-9: in ${language} en ${displayMode}`, () => {
      stubTops(5);
      openApp({ language, displayMode });
      get('home-tops-next').should('have.attr', 'aria-label', texts.home.topNext).and('have.css', 'border-top-width', '2px');
      expectOnlyBlackAndWhite();
    });
  });
});

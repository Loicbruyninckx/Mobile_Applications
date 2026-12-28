import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';

const [ALFA] = FAKE_GROUPS;
const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

function login() {
  get('email-input').type('test@voorbeeld.be');
  get('password-input').type('wachtwoord');
  get('login-button').click();
  get('home-hotspot').should('exist');
}

/** Controleert dat alles wat klikbaar is op het zichtbare scherm een naam heeft voor de schermlezer. */
function expectNamedControls() {
  cy.get('button, a, [role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="radio"]')
    .filter(':visible')
    .should('have.length.greaterThan', 0)
    .each(($control) => {
      expect($control.attr('aria-label'), `label van "${$control.text()}"`).to.match(/\S/);
    });
}

describe('Code opruimen (Story_011)', () => {
  beforeEach(() => {
    stubBackend();
    cy.viewport(360, 740);
  });

  it('AC1: /details/1 stuurt een uitgelogde bezoeker naar login', () => {
    cy.visit('/details/1');
    get('login-button').should('be.visible');
    cy.location('pathname').should('equal', '/login');
  });

  // Sinds Story_023 heeft de app wel een detailscherm. Een onbekende rating stuurt niet meer door, maar zegt dat ze er niet is.
  it('AC1: /details/1 zegt een ingelogde bezoeker dat de rating er niet is, en de tabs blijven werken', () => {
    cy.visit('/login');
    cy.waitForHydration();
    login();
    cy.visit('/details/1');
    get('detail-missing').should('be.visible').and('contain.text', 'Rating niet gevonden');
    get('detail-beer-name').should('not.exist');
    cy.waitForHydration();
    get('detail-home').click();
    get('home-hotspot').should('be.visible');
    cy.location('pathname').should('equal', '/');
    cy.contains('Item Detail').should('not.exist');
    get('tab-profiel').click();
    get('profile-username').should('be.visible');
    get('tab-index').click();
    get('home-hotspot').should('be.visible');
  });

  it('AC3: kaarten en de link in Jouw week hebben een duidelijke naam en werken nog', () => {
    cy.visit('/login');
    cy.waitForHydration();
    login();
    get('home-week-top').should('have.attr', 'aria-label', 'Mijn top');
    get('home-hotspot')
      .should('have.attr', 'aria-label')
      .and('match', /^Hotspot van de week: Testcafé, gemiddeld 4(,0)? van 5 sterren, 8 ratings in Alfa$/);
    expectNamedControls();
    get('home-week-top').click();
    get('ratings-sort').should('be.visible');
    expectNamedControls();
    get('tab-groepen').click();
    cy.get(`[aria-label="${ALFA.name}, 1 lid"]`).should('be.visible');
    expectNamedControls();
    get('tab-toevoegen').click();
    get('photo-gallery').should('exist');
    expectNamedControls();
    get('tab-profiel').click();
    get('profile-username').should('be.visible');
    expectNamedControls();
    get('tab-groepen').click();
    cy.get(`[aria-label="${ALFA.name}, 1 lid"]`).click();
    cy.location('pathname').should('equal', `/groepen/${ALFA.id}`);
  });
});

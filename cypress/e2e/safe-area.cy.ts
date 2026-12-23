import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';

const INSETS = { top: 40, bottom: 24 };
const NO_INSETS = { top: 0, bottom: 0 };
const PADDING = 20;
const [ALFA, BETA] = FAKE_GROUPS;

/** Laat de browser een veilige zone melden aan react-native-safe-area-context, zoals een gsm met notch. */
function fakeInsets(win: Window, insets: typeof INSETS) {
  const original = win.getComputedStyle.bind(win);
  cy.stub(win, 'getComputedStyle').callsFake((element: HTMLElement, pseudo?: string) => {
    const isInsetElement = element.style?.transitionProperty === 'padding';
    return isInsetElement
      ? { paddingTop: `${insets.top}px`, paddingBottom: `${insets.bottom}px`, paddingLeft: '0px', paddingRight: '0px' }
      : original(element, pseudo);
  });
}

function openLogin(insets: typeof INSETS) {
  stubBackend();
  cy.viewport(360, 740);
  cy.visit('/login', { onBeforeLoad: (win) => fakeInsets(win, insets) });
  cy.waitForHydration();
}

function openApp(insets: typeof INSETS) {
  openLogin(insets);
  cy.get('[data-testid="email-input"]').type('test@voorbeeld.be');
  cy.get('[data-testid="password-input"]').type('wachtwoord');
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="home-hotspot"]').should('exist');
}

/** Wacht tot het element op de juiste hoogte staat, want de browser meldt de veilige zone pas na het laden. */
function expectTop(element: Cypress.Chainable<JQuery<HTMLElement>>, min: number, max = min) {
  element.should(($element) => {
    expect($element[0].getBoundingClientRect().top).to.be.within(min, max);
  });
}

function title(text: string) {
  return cy.contains(':visible', new RegExp(`^${text}$`));
}

describe('Veilige zones (Story_002)', () => {
  [INSETS, NO_INSETS].forEach((insets) => {
    it(`AC1, AC2, AC5: elk scherm houdt bovenaan ${insets.top} en onderaan ${insets.bottom} één keer vrij`, () => {
      const start = insets.top + PADDING;

      openLogin(insets);
      expectTop(title('BIERAPP'), start, start + 12);
      cy.get('[data-testid="switch-mode-button"]')
        .scrollIntoView()
        .should(($link) => {
          expect($link[0].getBoundingClientRect().bottom).to.be.at.most(740 - insets.bottom - PADDING + 1);
        });

      openApp(insets);
      expectTop(cy.get('[data-testid="home-screen"]'), insets.top);
      cy.get('[data-testid="tab-bar"]').should('have.css', 'padding-bottom', `${insets.bottom + 6}px`);

      cy.get('[data-testid="tab-mijn-ratings"]').click();
      expectTop(title('Mijn top'), start, start + 12);
      cy.get('[data-testid="tab-toevoegen"]').click();
      expectTop(cy.get('[data-testid="rating-close"]'), start);
      cy.get('[data-testid="tab-profiel"]').click();
      expectTop(cy.get('[data-testid="profile-screen"]'), insets.top);
      cy.get('[data-testid="tab-groepen"]').click();
      expectTop(title('Je groepen'), start, start + 12);
      cy.get(`[data-testid="group-card-${ALFA.id}"]`).click();
      expectTop(cy.get('[data-testid="group-back"]'), start + 14);
    });
  });
});

/** De Android-terugknop roept dezelfde functie op als de knop op het scherm. De knop van Android zelf test je op een gsm. */
describe('Terug van groepsdetail naar Groepen (Story_002, AC4)', () => {
  beforeEach(() => openApp(NO_INSETS));

  const goBackToGroepen = () => {
    cy.get('[data-testid="group-back"]:visible').click();
    cy.location('pathname').should('eq', '/groepen');
    cy.get('[data-testid="new-group-button"]').should('be.visible');
  };

  it('vanaf Groepen', () => {
    cy.get('[data-testid="tab-groepen"]').click();
    cy.get(`[data-testid="group-card-${BETA.id}"]`).click();
    goBackToGroepen();
  });

  it('vanaf de hotspot op Home', () => {
    cy.get('[data-testid="home-hotspot"]').click();
    cy.location('pathname').should('eq', `/groepen/${ALFA.id}`);
    goBackToGroepen();
  });

  it('vanaf de hotspot, terwijl er nog een andere groep openstond', () => {
    cy.get('[data-testid="tab-groepen"]').click();
    cy.get(`[data-testid="group-card-${BETA.id}"]`).click();
    cy.location('pathname').should('eq', `/groepen/${BETA.id}`);
    cy.get('[data-testid="tab-index"]').click();
    cy.get('[data-testid="home-hotspot"]').click();
    cy.location('pathname').should('eq', `/groepen/${ALFA.id}`);
    goBackToGroepen();
  });

  it('via een rechtstreekse link', () => {
    cy.visit(`/groepen/${ALFA.id}`);
    cy.waitForHydration();
    goBackToGroepen();
  });
});

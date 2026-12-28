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

describe('Offline balk onder de statusbalk (Story_007, AC1)', () => {
  it('de statusbalk blijft vrij en die ruimte staat er niet dubbel', () => {
    openApp(INSETS);
    cy.window().then((win) => {
      Object.defineProperty(win.navigator, 'onLine', { configurable: true, get: () => false });
      win.dispatchEvent(new win.Event('offline'));
    });
    expectTop(cy.get('[data-testid="offline-banner"]'), INSETS.top);
    cy.get('[data-testid="offline-banner"]').then(($banner) => {
      expectTop(cy.get('[data-testid="home-screen"]'), $banner[0].getBoundingClientRect().bottom);
    });
    cy.get('[data-testid="tab-bar"]').should('have.css', 'padding-bottom', `${INSETS.bottom + 6}px`);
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

  // De hotspot opent sinds Story_021 het café en niet meer de groep. Terug gaat daar naar het vorige scherm.
  const openHotspotAndGoBack = () => {
    cy.get('[data-testid="home-hotspot"]').click();
    cy.location('pathname').should('eq', '/cafe/cafe');
    cy.get('[data-testid="cafe-name"]').should('be.visible').and('have.text', 'Testcafé');
    cy.get('[data-testid="cafe-back"]').click();
    cy.location('pathname').should('eq', '/');
    cy.get('[data-testid="home-hotspot"]').should('be.visible');
  };

  it('de hotspot op Home opent het café, en terug gaat naar Home', openHotspotAndGoBack);

  it('na het café van de hotspot staat de groep die openstond er nog, en die gaat terug naar Groepen', () => {
    cy.get('[data-testid="tab-groepen"]').click();
    cy.get(`[data-testid="group-card-${BETA.id}"]`).click();
    cy.location('pathname').should('eq', `/groepen/${BETA.id}`);
    cy.get('[data-testid="tab-index"]').click();
    openHotspotAndGoBack();
    cy.get('[data-testid="tab-groepen"]').click();
    cy.location('pathname').should('eq', `/groepen/${BETA.id}`);
    goBackToGroepen();
  });

  it('via een rechtstreekse link', () => {
    cy.visit(`/groepen/${ALFA.id}`);
    cy.waitForHydration();
    goBackToGroepen();
  });

  it('na het verversen van de groep, via Home en terug naar de tab Groepen (review N72)', () => {
    cy.visit(`/groepen/${ALFA.id}`);
    cy.waitForHydration();
    cy.get('[data-testid="group-back"]').should('be.visible');
    cy.get('[data-testid="tab-index"]').click();
    cy.location('pathname').should('eq', '/');
    cy.get('[data-testid="tab-groepen"]').click();
    cy.location('pathname').should('eq', `/groepen/${ALFA.id}`);
    goBackToGroepen();
  });
});

/**
 * Een open toetsenbord maakt het scherm op Android kleiner (adjustResize). Hier is het venster zelf 380 hoog.
 * Dat bewijst alleen dat de indeling klopt. Het echte toetsenbord test je op een gsm.
 */
describe('Bereikbaar op een klein scherm (Story_002, AC1 en AC3)', () => {
  const KEYBOARD_HEIGHT = 360;

  function expectInsideView(selector: string) {
    cy.get(`${selector}:visible`).should(($element) => {
      const { top, bottom } = $element[0].getBoundingClientRect();
      const view = $element[0].ownerDocument.documentElement.clientHeight;
      expect(top, 'bovenkant').to.be.at.least(INSETS.top);
      expect(bottom, 'onderkant').to.be.at.most(view - INSETS.bottom);
    });
  }

  it('Toevoegen: review typen en "Post rating" bereiken', () => {
    openApp(INSETS);
    cy.get('[data-testid="tab-toevoegen"]').click();
    cy.viewport(360, 740 - KEYBOARD_HEIGHT);
    cy.get('[data-testid="review-input"]').scrollIntoView().type('Lekker fris');
    cy.get('[data-testid="review-input"]').should('have.value', 'Lekker fris');
    expectInsideView('[data-testid="save-rating-button"]');
    cy.get('[data-testid="save-rating-button"]').click();
    cy.get('[data-testid="rating-error"]').should('be.visible');
  });

  it('Login en registreren: elk veld en de knop zijn bereikbaar', () => {
    openLogin(INSETS);
    // Wacht op de veilige zone. Anders schuift de inhoud nog op na het scrollen.
    expectTop(title('BIERAPP'), INSETS.top + PADDING, INSETS.top + PADDING + 12);
    cy.viewport(360, 740 - KEYBOARD_HEIGHT);
    ['email-input', 'password-input', 'login-button', 'switch-mode-button'].forEach((id) => {
      cy.get(`[data-testid="${id}"]`).scrollIntoView();
      expectInsideView(`[data-testid="${id}"]`);
    });
    cy.get('[data-testid="switch-mode-button"]').click();
    ['username-input', 'email-input', 'password-input', 'register-button'].forEach((id) => {
      cy.get(`[data-testid="${id}"]`).scrollIntoView();
      expectInsideView(`[data-testid="${id}"]`);
    });
  });

  it('Mijn ratings: de laatste kaart staat na scrollen volledig boven de tabbalk', () => {
    openApp(INSETS);
    cy.get('[data-testid="tab-mijn-ratings"]').click();
    cy.get('[data-testid="rating-card"]').should('have.length', 8).last().scrollIntoView();
    cy.get('[data-testid="tab-bar"]').then(($bar) => {
      const barTop = $bar[0].getBoundingClientRect().top;
      cy.get('[data-testid="rating-card"]')
        .last()
        .should(($card) => expect($card[0].getBoundingClientRect().bottom).to.be.at.most(barTop));
    });
  });
});

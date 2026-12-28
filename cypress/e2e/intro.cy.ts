import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { stubBackend } from '../support/fakeBackend';
import { expectGoodButtons, get, MY_ID, openApp } from '../support/storedPhotos';

const OTHER_ID = '00000000-0000-4000-8000-000000000007';

interface Accounts {
  /** Wie nu inlogt. */
  userId: string;
  /** De accounts waarvan Supabase bewaart dat ze de uitleg zagen. */
  seen: string[];
  /** Wat de app bij het account bewaart. */
  saved: unknown[];
  isReadBroken: boolean;
  isSaveBroken: boolean;
  delay: number;
}

/** Bootst Supabase Auth na. De bewaarde login zegt altijd "niet gezien": alleen een verse vraag telt. */
function stubAccounts(start: Partial<Accounts> = {}): Accounts {
  const accounts: Accounts = { userId: MY_ID, seen: [], saved: [], isReadBroken: false, isSaveBroken: false, delay: 0, ...start };
  const user = (metadata: object = {}) => ({ id: accounts.userId, aud: 'authenticated', email: 'test@voorbeeld.be', user_metadata: { username: 'test', ...metadata } });
  stubBackend();
  cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
  cy.intercept('POST', '**/auth/v1/token*', (req) =>
    req.reply({ access_token: 'nep.nep.nep', token_type: 'bearer', expires_in: 3600, refresh_token: 'nep', user: user() }),
  );
  cy.intercept('GET', '**/auth/v1/user*', (req) => {
    if (accounts.isReadBroken) req.destroy();
    else req.reply({ body: user(accounts.seen.includes(accounts.userId) ? { seen_intro: true } : {}), delay: accounts.delay });
  }).as('asked');
  cy.intercept('PUT', '**/auth/v1/user*', (req) => {
    accounts.saved.push(req.body.data);
    if (accounts.isSaveBroken) return req.reply({ statusCode: 500, body: { message: 'fout' } });
    accounts.seen.push(accounts.userId);
    return req.reply(user({ seen_intro: true }));
  }).as('saved');
  return accounts;
}

const expectIntro = () => {
  get('intro-screen').should('be.visible');
  cy.location('pathname').should('equal', '/uitleg');
};
const expectHomeWithoutIntro = () => {
  cy.location('pathname').should('equal', '/');
  get('home-week').should('be.visible');
  get('tab-bar').should('be.visible');
  cy.wait(300);
  cy.location('pathname').should('equal', '/');
};
/** Naar een ander scherm en terug, want Home vraagt het bij elk bezoek zolang het antwoord niet gekend is. */
const visitHomeAgain = () => {
  get('tab-mijn-ratings').click();
  get('tab-index').click();
};

describe('De uitleg bij de eerste keer inloggen (Story_026)', () => {
  (['intro-skip', 'intro-done'] as const).forEach((button) => {
    it(`AC1, AC2: ze verschijnt vanzelf zonder tabbalk, en na "${button}" nooit meer`, () => {
      const accounts = stubAccounts();
      openApp();
      expectIntro();
      get('tab-bar').should('not.exist');
      get('intro-back').should('not.exist');
      [nl.intro.title, nl.intro.text, nl.intro.do1, nl.intro.do4, nl.intro.star, nl.intro.heart, nl.intro.settings].forEach((text) =>
        get('intro-screen').should('contain.text', text),
      );
      get(button).click();
      expectHomeWithoutIntro();
      cy.wrap(accounts).its('saved').should('deep.equal', [{ seen_intro: true }]);
      visitHomeAgain();
      expectHomeWithoutIntro();
      cy.reload();
      cy.wait('@asked');
      expectHomeWithoutIntro();
      cy.wrap(accounts).its('saved').should('have.length', 1);
    });
  });

  it('AC2: ook wie met de browser teruggaat, ziet ze niet meer', () => {
    const accounts = stubAccounts();
    openApp();
    expectIntro();
    cy.go('back');
    expectHomeWithoutIntro();
    cy.wrap(accounts).its('saved').should('have.length', 1);
  });

  it('BR-88: wie ze op een ander toestel zag, krijgt ze niet, ook al weet de bewaarde login dat niet', () => {
    stubAccounts({ seen: [MY_ID] });
    openApp();
    cy.wait('@asked');
    expectHomeWithoutIntro();
    visitHomeAgain();
    expectHomeWithoutIntro();
    cy.get('@asked.all').should('have.length', 1);
  });

  it('BR-88: een ander account op hetzelfde toestel krijgt zijn eigen uitleg', () => {
    const accounts = stubAccounts();
    openApp();
    get('intro-skip').click();
    expectHomeWithoutIntro();
    get('tab-profiel').click();
    get('logout-button').click();
    get('login-button').should('be.visible').then(() => {
      accounts.userId = OTHER_ID;
    });
    get('email-input').clear().type('ander@voorbeeld.be');
    get('password-input').clear().type('wachtwoord');
    get('login-button').click();
    expectIntro();
    get('intro-done').click();
    expectHomeWithoutIntro();
    cy.wrap(accounts).its('seen').should('deep.equal', [MY_ID, OTHER_ID]);
  });

  it('AC3: mislukt het bewaren, dan gaat de gebruiker toch naar Home, en komt ze pas bij de volgende start terug', () => {
    stubAccounts({ isSaveBroken: true });
    openApp();
    get('intro-done').click();
    cy.wait('@saved');
    expectHomeWithoutIntro();
    visitHomeAgain();
    expectHomeWithoutIntro();
    cy.get('[data-testid$="-error"]').should('not.exist');
    cy.reload();
    expectIntro();
  });

  it('AC3, BR-88: valt het bewaren weg en wisselt het account, dan ziet elk account ze één keer per start', () => {
    const accounts = stubAccounts();
    cy.intercept('PUT', '**/auth/v1/user*', (req) => {
      accounts.saved.push(req.body.data);
      req.destroy();
    });
    const switchTo = (userId: string) => {
      get('tab-profiel').click();
      get('logout-button').click();
      get('login-button').should('be.visible').then(() => {
        accounts.userId = userId;
      });
      get('email-input').clear().type('ander@voorbeeld.be');
      get('password-input').clear().type('wachtwoord');
      get('login-button').click();
    };
    openApp();
    get('intro-skip').click();
    expectHomeWithoutIntro();
    switchTo(OTHER_ID);
    expectIntro();
    get('intro-skip').click();
    expectHomeWithoutIntro();
    switchTo(MY_ID);
    expectHomeWithoutIntro();
    cy.get('[data-testid$="-error"]').should('not.exist');
    cy.wrap(accounts).its('seen').should('deep.equal', []);
    cy.reload();
    expectIntro();
  });

  it('BR-88: een traag antwoord over het vorige account opent de uitleg niet bij het volgende', () => {
    const accounts = stubAccounts({ delay: 4000 });
    openApp();
    get('tab-profiel').click();
    get('logout-button').click();
    get('login-button').should('be.visible').then(() => {
      accounts.userId = OTHER_ID;
      accounts.seen = [OTHER_ID];
      accounts.delay = 0;
    });
    get('email-input').clear().type('ander@voorbeeld.be');
    get('password-input').clear().type('wachtwoord');
    get('login-button').click();
    expectHomeWithoutIntro();
    cy.wait(4000);
    expectHomeWithoutIntro();
    cy.wrap(accounts).its('saved').should('deep.equal', []);
  });

  it('een uitgelogde bezoeker van de link komt op login', () => {
    stubAccounts();
    cy.visit('/uitleg');
    cy.location('pathname').should('equal', '/login');
    get('intro-screen').should('not.exist');
  });

  it('BR-89: zonder verbinding staat Home er gewoon, en later komt de uitleg alsnog', () => {
    const accounts = stubAccounts({ isReadBroken: true });
    openApp();
    cy.wait('@asked');
    expectHomeWithoutIntro();
    cy.get('[data-testid$="-error"]').should('not.exist').then(() => {
      accounts.isReadBroken = false;
    });
    visitHomeAgain();
    expectIntro();
  });

  it('BR-89: een traag antwoord houdt Home niet tegen en stoort niet op een ander scherm', () => {
    stubAccounts({ delay: 1500 });
    openApp();
    get('home-week').should('be.visible');
    get('tab-toevoegen').click();
    cy.wait(2500);
    cy.location('pathname').should('equal', '/toevoegen');
    get('intro-screen').should('not.exist');
    get('rating-close').click();
    expectIntro();
  });

  it('AC4: via Instellingen opent ze opnieuw, en terug gaat naar Instellingen', () => {
    const accounts = stubAccounts();
    openApp();
    get('intro-done').scrollIntoView().click();
    const openFromSettings = () => {
      get('settings-intro').scrollIntoView().should('contain.text', nl.settings.intro).click();
      get('intro-screen').should('be.visible');
      get('intro-skip').should('not.exist');
      get('intro-done').should('have.text', nl.common.close);
      // Ze begint bovenaan, ook al was de eerste keer tot onderaan gescrold.
      get('intro-back').should('be.visible');
    };
    get('tab-profiel').click();
    get('settings-button').click();
    openFromSettings();
    get('intro-back').click();
    cy.location('pathname').should('equal', '/instellingen');
    openFromSettings();
    get('intro-done').click();
    cy.location('pathname').should('equal', '/instellingen');
    get('settings-back').click();
    get('profile-username').should('be.visible');
    cy.wrap(accounts).its('saved').should('have.length', 1);
  });

  ([['nl', nl], ['fr', fr], ['en', en]] as const).forEach(([language, texts]) => {
    it(`AC6: de privacytekst zegt dat we het bewaren, in ${language}`, () => {
      stubAccounts({ seen: [MY_ID] });
      openApp({ language });
      cy.visit('/privacy');
      get('privacy-screen').should('contain.text', texts.privacy.data.intro);
    });

    (['normal', 'white-on-black', 'black-on-white'] as const).forEach((displayMode) => {
      it(`DoD-9: ze past op 320 en 360 breed, in ${language} en ${displayMode}`, () => {
        stubAccounts();
        openApp({ language, displayMode });
        expectIntro();
        [320, 360].forEach((width) => {
          cy.viewport(width, 740);
          expectTextFitsWidth('intro-screen');
        });
        expectGoodButtons(['intro-skip', 'intro-done']);
        get('intro-skip').should('have.text', texts.intro.skip);
        Object.values(texts.intro).forEach((text) => get('intro-screen').should('contain.text', text));
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
        get('intro-done').click();
        get('tab-profiel').click();
        get('settings-button').click();
        expectGoodButtons(['settings-intro']);
        get('settings-intro').click();
        expectGoodButtons(['intro-back', 'intro-done']);
        expectTextFitsWidth('intro-screen');
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
      });
    });
  });
});

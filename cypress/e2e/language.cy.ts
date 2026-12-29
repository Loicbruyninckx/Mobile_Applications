import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { DISPLAY_KEY, expectOnlyBlackAndWhite, pressKey } from '../support/display';
import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';

type Language = 'nl' | 'fr' | 'en';

const LANGUAGE_KEY = 'bierapp.language';
const TEXTS = { nl, fr, en };
const LANGUAGES: Language[] = ['nl', 'fr', 'en'];
const FOREIGN: ('fr' | 'en')[] = ['fr', 'en'];
const [ALFA] = FAKE_GROUPS;

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const storedLanguage = () => cy.window().then((win) => win.localStorage.getItem(LANGUAGE_KEY));

interface Device {
  /** De talen van het toestel, in volgorde. */
  languages?: string[];
  stored?: string;
  displayMode?: string;
}

/** Opent de app op een toestel met deze talen, en met wat er al bewaard was. Dit spec zet de taal niet vast op Nederlands. */
function open(path: string, { languages = ['nl-BE'], stored, displayMode }: Device = {}) {
  cy.on('window:before:load', (win) => {
    Object.defineProperty(win.navigator, 'languages', { configurable: true, get: () => languages });
    Object.defineProperty(win.navigator, 'language', { configurable: true, get: () => languages[0] });
  });
  cy.viewport(360, 740);
  cy.visit(path, {
    onBeforeLoad: (win) => {
      if (stored !== undefined) win.localStorage.setItem(LANGUAGE_KEY, stored);
      if (displayMode !== undefined) win.localStorage.setItem(DISPLAY_KEY, displayMode);
    },
  });
  cy.waitForHydration();
}

function login() {
  get('email-input').type('test@voorbeeld.be');
  get('password-input').type('wachtwoord');
  get('login-button').click();
  get('home-week').should('exist');
}

function openApp(device: Device) {
  open('/login', device);
  login();
}

function openSettings() {
  get('tab-profiel').click();
  get('settings-button').click();
  get('settings-screen').should('be.visible');
}

function chooseOnLogin(language: Language) {
  get('language-button').click();
  get(`language-option-${language}`).click();
  get(`language-option-${language}`).should('not.exist');
}

const expectPageLanguage = (language: Language) => cy.get('html').should('have.attr', 'lang', language);

/** Woorden die in geen enkele Franse of Engelse tekst van de app staan. */
const DUTCH_WORDS = /\b(jij|jouw|het|een|niet|geen|naar|wordt|voor|bier|bieren|groep|groepen|leden|kies|typ|laden|opnieuw|terug|sluiten|annuleren|vandaag|gisteren|verplicht|sterren|instellingen)\b/i;

/** Alle zichtbare tekst en alle tekst voor de schermlezer op het scherm. */
function readTexts($root: JQuery<HTMLElement>): string[] {
  return $root
    .find('*')
    .toArray()
    .filter((element) => element.getClientRects().length > 0)
    .flatMap((element) => [
      ...Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? ''),
      element.getAttribute('aria-label') ?? '',
      element.getAttribute('placeholder') ?? '',
    ])
    .filter((text) => text.trim() !== '');
}

/** Geen Nederlands woord op het scherm, en geen sleutel zoals "add.post" die niet vertaald werd (AC4). */
function expectNoDutch() {
  cy.get('#root').should(($root) => {
    const texts = readTexts($root);
    expect(texts.length, 'teksten op het scherm').to.be.greaterThan(5);
    expect(texts.filter((text) => DUTCH_WORDS.test(text) || /^[a-z]+\.[a-zA-Z.]+$/.test(text) || text.includes('{{'))).to.deep.equal([]);
  });
}

/** Elke tekst, behalve een icoon, past in haar knop, tab of keuze, en steekt niet buiten het scherm (design hoofdstuk 7). Een rij die je opzij schuift, telt niet mee. */
function expectNothingCut() {
  cy.get('#root').should(($root) => {
    const width = $root[0].ownerDocument.documentElement.clientWidth;
    const elements = $root.find('*').toArray().filter((element) => element.getClientRects().length > 0);
    const scrollsSideways = (element: HTMLElement) =>
      elements.some((parent) => parent !== element && parent.contains(element) && getComputedStyle(parent).overflowX === 'auto' && parent.scrollWidth > parent.clientWidth + 1);
    const cut = elements
      .filter((element) => Array.from(element.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && /[\p{L}\d]/u.test(node.textContent ?? '')))
      .filter((element) => !scrollsSideways(element))
      .filter((element) => {
        const range = element.ownerDocument.createRange();
        range.selectNodeContents(element);
        const text = range.getBoundingClientRect();
        const box = element.closest('[role="button"], [role="tab"], [role="radio"], [role="link"], [role="checkbox"]')?.getBoundingClientRect();
        const outsideBox = box !== undefined && (text.left < box.left - 1 || text.right > box.right + 1 || text.top < box.top - 1 || text.bottom > box.bottom + 1);
        return text.left < -1 || text.right > width + 1 || outsideBox;
      })
      .map((element) => element.textContent);
    expect(cut, 'afgekapte tekst').to.deep.equal([]);
  });
}

function check() {
  expectNoDutch();
  expectNothingCut();
}

describe('De taal bij de start (Story_015, AC1 en AC9)', () => {
  const cases: [string[], Language][] = [
    [['nl-BE', 'en'], 'nl'],
    [['fr-BE', 'nl'], 'fr'],
    [['en-US'], 'en'],
    [['de-DE', 'nl'], 'en'],
  ];
  cases.forEach(([languages, language]) => {
    it(`BR-54: een toestel in ${languages.join(', ')} start in ${language}, en er wordt niets bewaard`, () => {
      open('/login', { languages });
      get('login-button').should('have.text', TEXTS[language].login.login);
      expectPageLanguage(language);
      cy.title().should('eq', 'Bierapp');
      cy.get('meta[name="description"]').should('have.attr', 'content', TEXTS[language].common.pageDescription);
      storedLanguage().should('equal', null);
    });
  });

  it('BR-55: de bewaarde keuze gaat voor op de taal van het toestel', () => {
    open('/login', { languages: ['nl-BE'], stored: 'fr' });
    get('login-button').should('have.text', fr.login.login);
  });

  ['de', ''].forEach((stored) => {
    it(`AC9: de ongeldige bewaarde waarde "${stored}" telt niet, zonder crash`, () => {
      open('/login', { languages: ['fr-FR'], stored });
      get('login-button').should('have.text', fr.login.login);
      expectPageLanguage('fr');
    });
  });
});

describe('De taal kiezen op login en registreren (Story_015, AC2)', () => {
  beforeEach(stubBackend);

  it('de knop toont de taal, opent de drie talen en sluit na een keuze of een tweede tik', () => {
    open('/login');
    get('language-button').should('have.attr', 'aria-label', 'Taal kiezen, nu Nederlands').and('have.attr', 'aria-expanded', 'false');
    get('language-button').invoke('outerHeight').should('be.gte', 48);
    get('language-button').click().should('have.attr', 'aria-expanded', 'true');
    cy.get('[role="radiogroup"]').should('have.attr', 'aria-label', 'Taal');
    ['Nederlands', 'Français', 'English'].forEach((name, index) => {
      get(`language-option-${LANGUAGES[index]}`).should('have.attr', 'aria-label', name).and('have.attr', 'aria-checked', String(index === 0));
    });
    get('language-button').click();
    get('language-option-fr').should('not.exist');

    chooseOnLogin('fr');
    get('login-button').should('have.text', fr.login.login);
    get('language-button').should('have.attr', 'aria-label', 'Choisir la langue, actuellement Français');
    expectPageLanguage('fr');
    chooseOnLogin('en');
    get('login-button').should('have.text', en.login.login);
    cy.reload();
    cy.waitForHydration();
    get('login-button').should('have.text', en.login.login);
    storedLanguage().should('equal', 'en');
  });

  it('met de pijltjestoetsen blijven de talen open en houdt de keuze de focus', () => {
    open('/login');
    get('language-button').click();
    get('language-option-nl').focus();
    pressKey('ArrowDown');
    get('login-button').should('have.text', fr.login.login);
    cy.focused().should('have.attr', 'data-testid', 'language-option-fr');
  });

  (['Enter', ' '] as const).forEach((key) => {
    it(`N59: na een keuze met ${key === ' ' ? 'de spatiebalk' : key} staat de focus weer op de taalknop`, () => {
      open('/login');
      get('language-button').focus();
      pressKey(key);
      get('language-option-nl').should('exist');
      pressKey('Tab');
      cy.focused().should('have.attr', 'data-testid', 'language-option-nl');
      pressKey(key);
      get('language-option-nl').should('not.exist');
      cy.focused().should('have.attr', 'data-testid', 'language-button').and('have.attr', 'aria-expanded', 'false');
      pressKey('Tab');
      cy.focused().should('have.attr', 'data-testid', 'email-input');
    });
  });

  it('op registreren blijven de velden, het vinkje en de foutmelding staan, en de melding wisselt mee', () => {
    cy.intercept('POST', '**/auth/v1/signup*', { statusCode: 422, body: { error_code: 'user_already_exists', msg: 'User already registered' } });
    open('/login?mode=register');
    get('username-input').type('test');
    get('email-input').type('a@voorbeeld.be');
    get('password-input').type('geheim123');
    get('register-button').click();
    get('consent-error').should('have.text', nl.login.consentMissing);
    chooseOnLogin('fr');
    get('consent-error').should('have.text', "Accepte d'abord la déclaration de confidentialité pour créer un compte.");
    get('consent-checkbox').should('have.attr', 'aria-label', "J'accepte la déclaration de confidentialité").click();
    get('register-button').click();
    get('login-error').should('have.text', fr.errors.emailTaken);
    chooseOnLogin('en');
    get('login-error').should('have.text', en.errors.emailTaken);
    get('username-input').should('have.value', 'test');
    get('email-input').should('have.value', 'a@voorbeeld.be');
    get('password-input').should('have.value', 'geheim123');
    get('consent-checkbox').should('have.attr', 'aria-checked', 'true');
  });

  it('een onverwachte Engelse fout van de server komt nooit op het scherm', () => {
    cy.intercept('POST', '**/auth/v1/token*', { statusCode: 400, body: { error_code: 'iets_nieuws', msg: 'Something odd' } });
    open('/login', { stored: 'fr' });
    get('email-input').type('a@voorbeeld.be');
    get('password-input').type('geheim123');
    get('login-button').click();
    get('login-error').should('have.text', fr.errors.generalInternet);
  });
});

describe('De taal kiezen in Instellingen (Story_015, AC2 en AC3)', () => {
  beforeEach(() => {
    stubBackend();
    cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
  });

  it('gaat meteen in op elk scherm, houdt ingevulde velden, en blijft na herladen en uitloggen', () => {
    openApp({});
    get('tab-toevoegen').click();
    get('review-input').type('Lekker fris');
    get('star-4').click();
    get('save-rating-button').click();
    get('rating-error').should('have.text', nl.add.beerMissing);
    openSettings();
    get('settings-language-nl').should('have.attr', 'aria-checked', 'true');
    get('settings-language-fr').click().should('have.attr', 'aria-checked', 'true');
    get('settings-screen').should('contain.text', fr.settings.saved);
    get('tab-index').should('have.attr', 'aria-label', 'Accueil');
    get('tab-toevoegen').click();
    get('review-input').should('have.value', 'Lekker fris');
    get('star-4').should('have.attr', 'aria-checked', 'true');
    get('rating-error').should('have.text', fr.add.beerMissing);
    cy.contains('4/5 · Très bon').should('exist');

    openSettings();
    cy.reload();
    cy.waitForHydration();
    get('settings-language-fr').should('have.attr', 'aria-checked', 'true');
    get('tab-profiel').click();
    get('logout-button').click();
    get('login-button').should('have.text', fr.login.login);
    storedLanguage().should('equal', 'fr');
  });

  it('AC9: weigert de browser de opslag, dan geldt de keuze tot de app sluit', () => {
    openApp({});
    openSettings();
    cy.window().then((win) => cy.stub(win.Storage.prototype, 'setItem').throws(new Error('vol')));
    get('settings-language-en').click();
    get('tab-profiel').should('have.attr', 'aria-label', 'Profile');
    get('settings-screen').should('contain.text', en.settings.saved);
  });

  it('de offline melding wisselt mee van taal', () => {
    openApp({});
    openSettings();
    cy.window().then((win) => {
      Object.defineProperty(win.navigator, 'onLine', { configurable: true, get: () => false });
      win.dispatchEvent(new win.Event('offline'));
    });
    LANGUAGES.forEach((language) => {
      get(`settings-language-${language}`).click();
      get('offline-banner').should('contain.text', TEXTS[language].offline.banner).and('have.attr', 'aria-label', TEXTS[language].offline.banner);
    });
  });
});

LANGUAGES.forEach((language) => {
  const t = TEXTS[language];

  it(`BR-58, AC6: account verwijderen in ${language} vraagt ${t.delete.word}, weigert de andere woorden en houdt de taal`, () => {
    stubBackend();
    cy.intercept('POST', '**/storage/v1/object/list/**', { body: [] });
    cy.intercept('POST', '**/rest/v1/rpc/delete_own_account*', { statusCode: 204 }).as('deleteAccount');
    cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
    openApp({ stored: language });
    get('tab-profiel').click();
    get('delete-account-button').click();
    get('delete-account-screen').should('contain.text', t.delete.typeWord.replace('$t(delete.word)', t.delete.word));
    const otherWords = LANGUAGES.filter((other) => other !== language).map((other) => TEXTS[other].delete.word);
    [...otherWords, t.delete.word.toLowerCase()].forEach((word) => {
      get('delete-confirm-input').clear().type(word);
      get('delete-confirm-button').should('have.attr', 'aria-disabled', 'true');
    });
    get('delete-confirm-input').clear().type(t.delete.word);
    get('delete-confirm-button').click();
    get('login-button').should('have.text', t.login.login);
    cy.get('@deleteAccount.all').should('have.length', 1);
    storedLanguage().should('equal', language);
  });

  it(`AC5: datum, tijd en score staan in ${language} juist`, () => {
    const expected = {
      nl: { score: '4,5', date: '1 jan 2026', ago: '3 u', abv: '9,5%' },
      fr: { score: '4,5', date: '1er janv. 2026', ago: '3 h', abv: '9,5\u00a0%' },
      en: { score: '4.5', date: '1 Jan 2026', ago: '3 h', abv: '9.5%' },
    }[language];
    stubBackend();
    const row = (id: string, score: number) => ({
      id,
      user_id: 'vriend',
      beer_id: 'bier',
      score,
      created_at: new Date(Date.now() - 3.5 * 60 * 60 * 1000).toISOString(),
      beer: { id: 'bier', name: 'Testbier', created_at: '2026-01-01T12:00:00Z' },
      author: { username: 'Vriend' },
      rating_shares: [{ group_id: ALFA.id }],
    });
    cy.intercept('GET', '**/rest/v1/ratings*', { body: [row('a', 4), row('b', 5)] });
    cy.intercept('GET', '**/rest/v1/beers*', { body: [{ id: 'bier', name: 'Testbier', abv: 9.5, created_at: '2026-01-01T12:00:00Z' }] });
    openApp({ stored: language });
    get('top-beer-1-score').should('have.attr', 'aria-label', t.score.outOfFive.replace('{{score}}', expected.score)).and('contain.text', expected.score);
    get('feed-card').first().should('contain.text', `· ${expected.ago}`);
    get('tab-toevoegen').click();
    get('beer-search').type('Test');
    get('beer-result').first().should('contain.text', expected.abv);
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('group-members-button').click();
    cy.contains(t.group.memberSince.replace('{{date}}', expected.date)).should('exist');
  });
});

describe('Een onbekend adres (Story_015, BR-56, review N57)', () => {
  LANGUAGES.forEach((language) => {
    const t = TEXTS[language].notFound;
    const openUnknown = (device: Device) => {
      open('/dit/bestaat/niet', { stored: language, ...device });
      get('not-found-screen').should('contain.text', t.title).and('contain.text', t.text);
    };

    it(`toont een eigen scherm in ${language}, met een knop terug naar het begin`, () => {
      stubBackend();
      openUnknown({});
      cy.contains('Unmatched Route').should('not.exist');
      expectNothingCut();
      if (language !== 'nl') expect(DUTCH_WORDS.test(Object.values(t).join(' ')), 'Nederlands woord').to.equal(false);
      get('not-found-home').should('have.text', t.home).and('have.attr', 'role', 'button').and('have.attr', 'aria-label', t.home);
      get('not-found-home').invoke('outerHeight').should('be.gte', 48);
      get('not-found-home').click();
      cy.location('pathname').should('eq', '/login');
      login();
    });

    (['black-on-white', 'white-on-black'] as const).forEach((displayMode) => {
      it(`is zuiver zwart-wit in ${language} en ${displayMode}`, () => {
        openUnknown({ displayMode });
        cy.get('body').should('contain.text', t.home);
        expectOnlyBlackAndWhite();
        get('not-found-home').should('have.css', 'border-top-width', '2px');
      });
    });
  });
});

FOREIGN.forEach((language) => {
  const t = TEXTS[language];

  describe(`Geen Nederlands en niets afgekapt in ${language} (Story_015, AC4)`, () => {
    beforeEach(stubBackend);

    it('login, registreren en privacy, met de versiedatum en het juiste woord', () => {
      open('/login', { stored: language });
      get('login-button').click();
      get('login-error').should('have.text', t.errors.fieldsMissing);
      get('login-button').should('have.text', t.login.login);
      get('language-button').should('contain.text', { fr: 'Français', en: 'English' }[language]);
      check();
      get('switch-mode-button').click();
      get('register-button').should('have.text', t.login.createAccount);
      check();
      get('privacy-link').click();
      get('privacy-version').should('have.text', { fr: 'Version du 29 décembre 2026', en: 'Version of 29 December 2026' }[language]);
      get('privacy-screen').should('contain.text', { fr: 'tape SUPPRIMER.', en: 'type DELETE.' }[language]).and('contain.text', t.privacy.device.language);
      check();
    });

    it('Home, Mijn ratings en Toevoegen', () => {
      openApp({ stored: language });
      get('home-hotspot').should('exist');
      check();
      get('tab-mijn-ratings').click();
      get('rating-card').should('have.length', 8);
      check();
      get('ratings-search').type('xyz');
      cy.contains(t.ratings.noResultTitle).should('be.visible');
      check();
      get('tab-toevoegen').click();
      get('star-3').click();
      check();
      get('beer-search').type('Nieuwste');
      get('beer-add').click();
      get('new-beer-abv').type('abc');
      get('new-beer-confirm').click();
      get('cafe-search').type('Kroeg');
      get('cafe-add').click();
      get('new-cafe-confirm').click();
      cy.contains(t.add.cafeFieldsMissing).should('exist');
      check();
    });

    it('lege schermen en een fout bij het laden', () => {
      cy.intercept('**/rest/v1/ratings*', { body: [] });
      cy.intercept('**/rest/v1/groups*', { body: [] });
      openApp({ stored: language });
      cy.contains(t.home.noGroupTitle).should('exist');
      check();
      get('tab-mijn-ratings').click();
      cy.contains(t.ratings.noneTitle).should('be.visible');
      check();
      cy.intercept('**/rest/v1/groups*', { statusCode: 500, body: { message: 'Internal error' } });
      get('tab-groepen').click();
      cy.contains(t.errors.groupsLoad).should('be.visible');
      check();
      get('tab-toevoegen').click();
      get('share-groups-error').should('have.text', t.errors.groupsLoad);
      check();
    });

    it('Groepen met een code, een groep, en een melding', () => {
      openApp({ stored: language });
      get('tab-groepen').click();
      get('join-code-input').type('K7P2QX').should(($input) => {
        expect($input[0].scrollWidth, 'de code past in het veld').to.be.at.most($input[0].clientWidth);
      });
      get('new-group-button').click();
      get('join-code-input').clear().type('AB');
      get('join-button').click();
      get('join-error').should('have.text', t.errors.codeLength.replace('{{length}}', '6'));
      check();
      get(`group-card-${ALFA.id}`).click();
      check();
      get('group-invite-button').click();
      get('group-members-button').click();
      cy.contains('[role="heading"]', t.group.members).should('be.visible');
      get('group-members-close').click();
      get('group-qr').should('have.attr', 'aria-label', t.group.qrLabel.replace('{{group}}', 'Alfa'));
      check();
      get('copy-code-button').click();
      get('group-toast').should('be.visible');
      check();
    });

    it('Profiel, naam wijzigen, Instellingen en account verwijderen', () => {
      openApp({ stored: language });
      get('tab-profiel').click();
      get('username-edit').click();
      get('profile-username-input').clear();
      get('username-save').click();
      cy.contains(t.errors.usernameLength.replace('{{min}}', '3').replace('{{max}}', '30')).should('exist');
      check();
      get('settings-button').click();
      get('settings-screen').should('contain.text', t.settings.displayInfo);
      // De namen van de talen staan altijd in hun eigen taal.
      check();
      get('settings-back').click();
      get('delete-account-button').click();
      check();
    });
  });
});

it('Frans in Wit op zwart: alleen zwart en wit, geen Nederlands en niets afgekapt (Story_014 en Story_015)', () => {
  stubBackend();
  open('/login', { stored: 'fr', displayMode: 'white-on-black' });
  get('language-button').click();
  expectOnlyBlackAndWhite();
  check();
  login();
  expectOnlyBlackAndWhite();
  check();
  openSettings();
  expectOnlyBlackAndWhite();
  check();
  get('tab-toevoegen').click();
  get('save-rating-button').click();
  expectOnlyBlackAndWhite();
  check();
});

import { stubBackend } from '../support/fakeBackend';

const PASSWORD = 'geheim123';
const EMAIL = 'nieuw@voorbeeld.be';
const CONSENT_ERROR = 'Ga eerst akkoord met de privacyverklaring om een account te maken.';

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

function open(path = '/login?mode=register') {
  cy.viewport(360, 740);
  cy.visit(path);
  cy.waitForHydration();
}

function fillFields() {
  get('username-input').type('test');
  get('email-input').type(EMAIL);
  get('password-input').type(PASSWORD);
}

const expectConsent = (checked: boolean) => get('consent-checkbox').should('have.attr', 'aria-checked', String(checked));

function expectFields(username: string, email: string, password: string) {
  get('username-input').should('have.value', username);
  get('email-input').should('have.value', email);
  get('password-input').should('have.value', password);
}

/** Akkoord gaan met de privacyverklaring bij het registreren, met een nagebootste Supabase (Story_012). */
describe('Akkoord bij het registreren (Story_012)', () => {
  beforeEach(() => {
    stubBackend();
    const user = {
      id: '00000000-0000-4000-8000-000000000001',
      aud: 'authenticated',
      email: EMAIL,
      user_metadata: { username: 'test' },
    };
    cy.intercept('POST', '**/auth/v1/signup*', {
      body: { access_token: 'nep.nep.nep', token_type: 'bearer', expires_in: 3600, refresh_token: 'nep', user },
    }).as('signup');
  });

  it('AC1, AC6: het vakje staat uit, is groot genoeg, heeft een naam en rol, en ontbreekt op inloggen', () => {
    open('/login');
    get('consent-checkbox').should('not.exist');
    get('switch-mode-button').click();
    expectConsent(false);
    get('consent-checkbox')
      .should('have.attr', 'role', 'checkbox')
      .and('have.attr', 'aria-label', 'Ik ga akkoord met de privacyverklaring')
      .then(($box) => expect($box[0].getBoundingClientRect().height).to.be.at.least(48));
  });

  it('AC6: de spatiebalk en Enter zetten het vakje aan en uit, één keer per druk (review N46)', () => {
    open();
    const press = (key: string, code: string, repeat = false) =>
      get('consent-checkbox').focus().trigger('keydown', { key, code, repeat }).then(($box) => {
        if (!repeat) cy.wrap($box).trigger('keyup', { key, code });
      });
    press(' ', 'Space');
    expectConsent(true);
    press(' ', 'Space', true);
    expectConsent(true);
    press(' ', 'Space');
    expectConsent(false);
    press('Enter', 'Enter');
    expectConsent(true);
  });

  it('AC2: zonder vinkje, ook na uitvinken, volgt een melding en geen aanvraag', () => {
    cy.intercept('**/auth/v1/**').as('auth');
    open();
    fillFields();
    get('register-button').click();
    get('consent-error').should('have.text', CONSENT_ERROR);
    get('login-error').should('not.exist');
    expectFields('test', EMAIL, PASSWORD);

    get('consent-checkbox').click();
    expectConsent(true);
    get('consent-error').should('not.exist');
    get('consent-checkbox').click();
    expectConsent(false);
    get('register-button').click();
    get('consent-error').should('be.visible');
    cy.get('@auth.all').should('have.length', 0);
    cy.get('@signup.all').should('have.length', 0);
  });

  it('een leeg veld gaat voor: er is hoogstens één melding', () => {
    open();
    get('register-button').click();
    get('login-error').should('have.text', 'Vul alle velden in.');
    get('consent-error').should('not.exist');
  });

  it('AC3, AC5: met vinkje lukt het, en na uitloggen is alles leeg', () => {
    cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
    open();
    fillFields();
    get('consent-checkbox').click();
    get('register-button').click();
    cy.wait('@signup').its('request.body').should('deep.include', { email: EMAIL, data: { username: 'test' } });
    get('home-greeting').should('have.text', 'Hey test');

    get('tab-profiel').click();
    get('logout-button').click();
    get('login-button').should('be.visible');
    get('email-input').should('have.value', '');
    get('password-input').should('have.value', '');
    get('switch-mode-button').click();
    expectFields('', '', '');
    expectConsent(false);
  });

  it('AC4, AC6: na de verklaring staat alles er nog, met het vinkje aan en uit', () => {
    open();
    fillFields();
    const readAndReturn = (goBack: () => void) => {
      get('privacy-link').click();
      get('privacy-screen').should('be.visible');
      goBack();
      get('register-button').should('be.visible');
      expectFields('test', EMAIL, PASSWORD);
    };
    readAndReturn(() => get('privacy-back').click());
    expectConsent(false);
    get('consent-checkbox').click();
    readAndReturn(() => get('privacy-back').click());
    expectConsent(true);
    readAndReturn(() => cy.go('back'));
    expectConsent(true);
  });

  it('BR-43: niets staat in de URL of in de opslag, en herladen maakt alles leeg', () => {
    open();
    fillFields();
    get('consent-checkbox').click();
    get('privacy-link').click();
    get('privacy-screen').should('be.visible');
    const expectNoTraces = () =>
      cy.window().then((win) => {
        const stored = JSON.stringify([{ ...win.localStorage }, { ...win.sessionStorage }, win.history.state, win.location.href]);
        [EMAIL, encodeURIComponent(EMAIL), PASSWORD].forEach((value) => expect(stored).not.to.contain(value));
      });
    expectNoTraces();
    get('privacy-back').click();
    get('register-button').should('be.visible');
    expectNoTraces();

    cy.reload();
    cy.waitForHydration();
    expectFields('', '', '');
    expectConsent(false);
  });

  it('AC5: wisselen naar inloggen en terug maakt alles leeg', () => {
    open();
    fillFields();
    get('consent-checkbox').click();
    get('switch-mode-button').click();
    get('email-input').should('have.value', '');
    get('password-input').should('have.value', '');
    get('switch-mode-button').click();
    expectFields('', '', '');
    expectConsent(false);
  });

  it('mislukt registreren, dan blijven de velden en het vinkje staan', () => {
    cy.intercept('POST', '**/auth/v1/signup*', { statusCode: 422, body: { error_code: 'user_already_exists', msg: 'x' } });
    open();
    fillFields();
    get('consent-checkbox').click();
    get('register-button').click();
    get('login-error').should('have.text', 'Er bestaat al een account met dit e-mailadres.');
    expectFields('test', EMAIL, PASSWORD);
    expectConsent(true);
  });
});

describe('Inhoud van de privacyverklaring (Story_013)', () => {
  it('AC2 tot AC4: toont de versiedatum, het akkoord, Vercel en het IP-adres', () => {
    open('/privacy');
    get('privacy-version').should('be.visible').and('have.text', 'Versie van 28 december 2026');
    ['De aanmaakdatum van je account geldt als datum van je akkoord.', 'Vercel', 'IP-adres', 'groepscode', 'zonder internet', 'Bij het posten staan al je groepen standaard aan.', 'oudere versie van de app', 'ML Kit'].forEach(
      (text) => get('privacy-screen').should('contain.text', text),
    );
  });
});

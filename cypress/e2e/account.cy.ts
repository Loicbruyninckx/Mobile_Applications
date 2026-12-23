import { stubBackend } from '../support/fakeBackend';

const PHOTO_ERROR =
  "Niet al je foto's konden verwijderd worden. Je account bestaat nog. Controleer je internet en probeer opnieuw.";
const ACCOUNT_ERROR = "Je foto's zijn verwijderd, maar we weten niet zeker of je account weg is. Probeer opnieuw.";

/** Foto's in de nagebootste opslag. */
let photos: string[] = [];

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/** Bootst het verwijderen na. Alle aanvragen worden onderschept: er wordt nooit een echt account verwijderd. */
function stubDelete() {
  cy.intercept('POST', '**/storage/v1/object/list/photos*', (req) => req.reply(photos.map((name) => ({ name })))).as('list');
  cy.intercept('DELETE', '**/storage/v1/object/photos*', (req) => {
    const removed: string[] = req.body.prefixes;
    photos = photos.filter((name) => !removed.some((path) => path.endsWith(`/${name}`)));
    req.reply(removed.map((name) => ({ name })));
  }).as('remove');
  cy.intercept('POST', '**/rest/v1/rpc/delete_own_account*', { statusCode: 204 }).as('deleteAccount');
  cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 403, body: { code: 'user_not_found', msg: 'weg' } });
}

function login() {
  get('email-input').type('test@voorbeeld.be');
  get('password-input').type('wachtwoord');
  get('login-button').click();
  get('tab-profiel').click();
}

function open(path = '/login') {
  photos = ['a.jpg', 'b.jpg'];
  stubBackend();
  stubDelete();
  cy.viewport(360, 740);
  cy.visit(path);
  cy.waitForHydration();
}

const typeWord = (word: string) => get('delete-confirm-input').clear().type(word);

/** Leest hoeveel sessies er in de browser staan. */
const storedSessions = () =>
  cy.window().then((win) => Object.keys(win.localStorage).filter((key) => key.endsWith('-auth-token')).length);

describe('Account verwijderen (Story_009)', () => {
  beforeEach(() => {
    open();
    login();
    get('delete-account-button').click();
  });

  it('AC1, AC2: legt uit wat verdwijnt en werkt pas na precies VERWIJDER', () => {
    cy.contains('Dit verdwijnt').should('be.visible');
    cy.contains('Dit blijft').should('exist');
    get('logout-button').should('not.exist');
    cy.focused().should('have.text', 'Account verwijderen?').and('have.attr', 'role', 'heading');
    get('delete-confirm-button').should('have.attr', 'aria-disabled', 'true');
    ['verwijder', 'VERWIJDE', 'VERWIJDER!', 'VER WIJDER'].forEach((word) => {
      typeWord(word);
      get('delete-confirm-button').should('have.attr', 'aria-disabled', 'true').click({ force: true });
    });
    // Sommige toetsenborden zetten zelf een spatie na een suggestie (review N28).
    ['VERWIJDER ', ' VERWIJDER', 'VERWIJDER'].forEach((word) => {
      typeWord(word);
      get('delete-confirm-button').should('not.have.attr', 'aria-disabled', 'true');
    });
    get('delete-confirm-button').invoke('outerHeight').should('be.gte', 48);
    cy.get('@list.all').should('have.length', 0);
    cy.get('@deleteAccount.all').should('have.length', 0);
  });

  it('AC2: annuleren of een andere tab openen verwijdert niets en maakt het veld leeg', () => {
    typeWord('VERWIJDER');
    get('delete-cancel').click();
    get('profile-username').should('be.visible');
    get('delete-account-button').click();
    get('delete-confirm-input').should('have.value', '');
    typeWord('VERWIJDER');
    get('tab-index').click();
    get('tab-profiel').click();
    get('profile-username').should('be.visible');
    cy.get('@list.all').should('have.length', 0);
    cy.get('@deleteAccount.all').should('have.length', 0);
  });

  it('AC3: na bevestiging volgt het loginscherm en is de sessie gewist, ook na herladen', () => {
    storedSessions().should('equal', 1);
    typeWord('VERWIJDER');
    get('delete-confirm-button').click();
    get('login-button').should('be.visible');
    cy.get('@remove.all').should('have.length', 1);
    cy.get('@deleteAccount.all').should('have.length', 1);
    storedSessions().should('equal', 0);
    cy.visit('/');
    get('login-button').should('be.visible');
  });

  it('AC7: zonder internet blijft het account, met een fout, en daarna lukt het', () => {
    cy.intercept('POST', '**/storage/v1/object/list/photos*', { forceNetworkError: true });
    typeWord('VERWIJDER');
    get('delete-confirm-button').click();
    get('delete-error').should('have.text', PHOTO_ERROR).and('have.attr', 'aria-live', 'polite');
    get('delete-confirm-input').should('have.value', 'VERWIJDER');
    cy.get('@deleteAccount.all').should('have.length', 0);
    stubDelete();
    get('delete-confirm-button').click();
    get('login-button').should('be.visible');
  });

  it('AC8: mislukt het account, dan volgt een fout, ook als je intussen van tab wisselde', () => {
    cy.intercept('POST', '**/rest/v1/rpc/delete_own_account*', { statusCode: 500, body: { message: 'x' }, delay: 1500 });
    typeWord('VERWIJDER');
    get('delete-confirm-button').click();
    get('delete-busy').should('have.text', 'Je account wordt verwijderd. Sluit de app niet.');
    get('delete-cancel').should('not.exist');
    get('tab-index').click();
    get('tab-profiel').click();
    get('delete-error').should('have.text', ACCOUNT_ERROR);
    // Door de lange fout staat de knop op een klein scherm onder de rand, dus eerst scrollen.
    get('delete-cancel').scrollIntoView().should('be.visible');
    stubDelete();
    get('delete-confirm-button').click();
    get('login-button').should('be.visible');
  });
});

describe('Privacyverklaring (Story_010)', () => {
  it('AC1: te lezen vanaf registreren, met de knop en de terugknop terug naar registreren', () => {
    open();
    get('privacy-link').should('not.exist');
    get('switch-mode-button').click();
    [() => get('privacy-back').click(), () => cy.go('back')].forEach((goBack) => {
      get('privacy-link').click();
      get('privacy-screen').should('be.visible');
      goBack();
      get('register-button').should('be.visible');
    });
  });

  it('AC2: te lezen vanaf Profiel, en met de knop en de terugknop terug naar Profiel', () => {
    open();
    login();
    [() => get('privacy-back').click(), () => cy.go('back')].forEach((goBack) => {
      get('privacy-row').click();
      get('privacy-screen').should('be.visible');
      goBack();
      get('profile-username').should('be.visible');
    });
    get('tab-index').click();
    get('home-screen').should('be.visible');
    get('tab-profiel').click();
    get('profile-username').should('be.visible');
  });

  it('AC3, AC4, AC6: rechtstreeks te openen zonder login, volledig te scrollen en met de verplichte inhoud', () => {
    open('/privacy');
    cy.location('pathname').should('equal', '/privacy');
    ['Supabase', 'Frankfurt', 'e-mailadres', 'gebruikersnaam', 'ratings', 'foto', 'locatie', 'groepen', 'typ VERWIJDER', 'Bieren en cafés'].forEach(
      (text) => get('privacy-screen').should('contain.text', text),
    );
    get('privacy-screen').should('contain.text', 'Daarna verdwijnt ze alleen als je je account verwijdert.');
    get('privacy-screen').scrollTo('bottom');
    cy.contains('Mail naar').should('be.visible');
    get('privacy-screen').scrollTo('top');
    get('privacy-back').click();
    get('login-button').should('be.visible');
  });

  it('ingelogd rechtstreeks geopend: terug gaat naar Profiel', () => {
    open();
    login();
    get('profile-username').should('be.visible');
    cy.intercept('GET', '**/rest/v1/profiles*', { body: [{ username: 'test' }] }).as('profile');
    cy.visit('/privacy');
    cy.waitForHydration();
    get('privacy-screen').should('be.visible');
    // De app weet pas na deze aanvraag dat je ingelogd bent. Wie eerder op terug tikt, komt op Home.
    cy.wait('@profile');
    cy.wait(500);
    get('privacy-back').click();
    get('profile-username').should('be.visible');
  });
});

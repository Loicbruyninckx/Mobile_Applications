import nl from '../../src/i18n/nl.json';
import { stubBackend } from '../support/fakeBackend';
import { get, MY_ID, openApp } from '../support/storedPhotos';

const BERT_ID = '00000000-0000-4000-8000-000000000007';
const SLOW_MS = 5000;

interface Session {
  id: string;
  name: string;
  metadata: object;
}
const anna: Session = { id: MY_ID, name: 'Anna', metadata: {} };
const bert: Session = { id: BERT_ID, name: 'Bert', metadata: { seen_intro: true } };

/**
 * Bootst Supabase na met een eigen token per account. Elke wijziging van een account antwoordt pas na 5 seconden (review N75).
 * `tokens` bevat de logins waarmee de app gegevens vraagt.
 */
function stubSessions(first: Session) {
  const state = { current: first, tokens: new Set<string>() };
  const toUser = ({ id, name, metadata }: Session) => ({ id, aud: 'authenticated', email: `${name}@voorbeeld.be`, user_metadata: { username: name, ...metadata } });
  stubBackend();
  cy.intercept('**/rest/v1/**', { middleware: true }, (req) => {
    state.tokens.add(String(req.headers.authorization).replace('Bearer ', '').split('.')[0]);
  });
  cy.intercept('GET', '**/rest/v1/profiles*', (req) => {
    const row = { id: state.current.id, username: state.current.name };
    req.reply(String(req.headers.accept).includes('vnd.pgrst.object') ? row : [row]);
  });
  cy.intercept('PATCH', '**/rest/v1/profiles*', (req) => req.reply({ username: req.body.username }));
  cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
  cy.intercept('POST', '**/auth/v1/token*', (req) =>
    req.reply({ access_token: `${state.current.name}.nep.nep`, token_type: 'bearer', expires_in: 3600, refresh_token: state.current.name, user: toUser(state.current) }),
  );
  cy.intercept('GET', '**/auth/v1/user*', (req) => req.reply(toUser(state.current)));
  cy.intercept('PUT', '**/auth/v1/user*', (req) => req.reply({ body: toUser({ ...anna, metadata: { seen_intro: true } }), delay: SLOW_MS })).as('lateAnswer');
  return state;
}

const closeIntro = () => {
  get('intro-skip').click();
  get('tab-profiel').click();
};
const rename = () => {
  get('tab-profiel').click();
  get('username-edit').click();
  get('profile-username-input').clear().type('Anna Nieuw');
  get('username-save').click();
};

describe('Een traag antwoord brengt een vorig account niet terug (Story_027, review N75)', () => {
  [
    { change: 'de uitleg sluiten', start: anna, act: closeIntro },
    { change: 'de naam wijzigen', start: { ...anna, metadata: { seen_intro: true } }, act: rename },
  ].forEach(({ change, start, act }) => {
    /** Anna wijzigt iets en logt uit voor het antwoord er is. */
    const logOutDuring = () => {
      const state = stubSessions(start);
      openApp();
      act();
      cy.get('@lateAnswer.all').should('have.length', 1);
      get('logout-button').click();
      get('login-button')
        .should('be.visible')
        .then(() => {
          state.current = bert;
        });
      return state;
    };

    it(`${change} en uitloggen: ook na het antwoord en na herladen blijft het login`, () => {
      logOutDuring();
      cy.wait('@lateAnswer');
      cy.wait(1000);
      cy.location('pathname').should('equal', '/login');
      cy.reload();
      get('login-button').should('be.visible');
      cy.location('pathname').should('equal', '/login');
    });

    it(`${change}, uitloggen en Bert logt in: hij houdt zijn eigen login en naam (review N78)`, () => {
      const state = logOutDuring();
      get('email-input').clear().type('bert@voorbeeld.be');
      get('password-input').clear().type('wachtwoord');
      get('login-button').click();
      get('home-greeting').should('contain.text', 'Bert');
      cy.wait('@lateAnswer');
      cy.wait(1000);
      get('home-greeting').should('contain.text', 'Bert').and('not.contain.text', 'Anna');
      cy.then(() => state.tokens.clear());
      get('tab-profiel').click();
      get('profile-username').should('have.text', 'Bert');
      get('tab-index').click();
      cy.wait(500);
      cy.then(() => expect([...state.tokens], 'de login van elke aanvraag').to.deep.equal(['Bert']));
      cy.reload();
      get('home-greeting').should('contain.text', 'Bert');
    });
  });
});

describe('Naam en foto wijzigen via Instellingen (Story_027, AC4)', () => {
  it('een nieuwe naam via Instellingen staat meteen op Profiel en Home', () => {
    stubSessions({ ...anna, metadata: { seen_intro: true } });
    cy.intercept('PUT', '**/auth/v1/user*', { body: {} });
    openApp();
    get('tab-profiel').click();
    get('settings-button').click();
    get('settings-username').click();
    get('profile-username-input').clear().type('Anna Nieuw');
    get('username-save').click();
    get('profile-toast').should('have.text', nl.profile.usernameSaved);
    get('profile-username').should('have.text', 'Anna Nieuw');
    get('tab-index').click();
    get('home-greeting').should('contain.text', 'Anna Nieuw');
  });
});

import { DISPLAY_KEY } from './display';
import { FAKE_GROUPS, stubBackend } from './fakeBackend';

export const MY_ID = '00000000-0000-4000-8000-000000000001';
export const FRIEND_ID = '00000000-0000-4000-8000-000000000002';
export const [ALFA, BETA] = FAKE_GROUPS;
const CREATED = '2026-01-01T12:00:00Z';
const GREEN = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="green"/></svg>';

export const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);

/** Een nagebootste database en opslag die onthouden wat de app bewaart (Story_016 en Story_017). */
export interface PhotoBackend {
  /** Het pad van de eigen profielfoto. Leeg betekent: geen foto. */
  avatar: string;
  friendAvatar: string;
  /** Het pad van de banner van Alfa. */
  banner: string;
  /** De maker van Alfa. */
  creator: string;
  /** Wat er met foto's gebeurde, in volgorde: `upload <pad>`, `bewaar <pad>`, `wis <pad>`. */
  log: string[];
  /** Alle paden per aanvraag voor links. */
  signed: string[][];
  /** Paden waarvan het bestand niet laadt. */
  broken: string[];
}

const wantsObject = (accept: unknown) => String(accept).includes('vnd.pgrst.object');

/** Bootst Supabase na, met een vriend in de groep die ook een rating heeft. Er gaat niets naar de echte database. */
export function stubPhotoBackend(start: Partial<PhotoBackend> = {}): PhotoBackend {
  const backend: PhotoBackend = { avatar: '', friendAvatar: '', banner: '', creator: MY_ID, log: [], signed: [], broken: [], ...start };
  const me = () => ({ id: MY_ID, username: 'test', avatar_url: backend.avatar, created_at: CREATED });
  const friend = () => ({ id: FRIEND_ID, username: 'Vriend', avatar_url: backend.friendAvatar, created_at: CREATED });
  const group = (base: { id: string; name: string }) => ({
    ...base,
    photo_url: base.id === ALFA.id ? backend.banner : '',
    invite_code: 'ABC234',
    created_by: base.id === ALFA.id ? backend.creator : MY_ID,
    created_at: CREATED,
    group_members: [{ count: 2 }],
  });

  stubBackend();
  cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
  cy.intercept('GET', '**/rest/v1/profiles*', (req) => req.reply(wantsObject(req.headers.accept) ? me() : [me()]));
  cy.intercept('GET', '**/rest/v1/groups*', (req) => {
    const id = String(req.query.id ?? '').replace('eq.', '');
    const rows = FAKE_GROUPS.filter((item) => id === '' || item.id === id).map(group);
    req.reply(wantsObject(req.headers.accept) ? rows[0] : rows);
  });
  cy.intercept('GET', '**/rest/v1/group_members*', (req) =>
    req.reply([
      { user_id: MY_ID, joined_at: CREATED, profile: me() },
      { user_id: FRIEND_ID, joined_at: CREATED, profile: friend() },
    ]),
  );
  cy.intercept('GET', '**/rest/v1/ratings*', (req) =>
    req.reply(
      [me(), friend()].map((author) => ({
        id: `rating-${author.username}`,
        user_id: author.id,
        beer_id: 'bier',
        score: 4,
        created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        beer: { id: 'bier', name: 'Testbier', created_at: CREATED },
        author,
        rating_shares: [{ group_id: ALFA.id }],
      })),
    ),
  );
  cy.intercept('PATCH', '**/rest/v1/profiles*', (req) => {
    backend.log.push(`bewaar ${req.body.avatar_url}`);
    backend.avatar = req.body.avatar_url;
    req.reply({ id: MY_ID });
  }).as('saveAvatar');
  cy.intercept('PATCH', '**/rest/v1/groups*', (req) => {
    backend.log.push(`bewaar ${req.body.photo_url}`);
    backend.banner = req.body.photo_url;
    req.reply({ id: ALFA.id });
  }).as('saveBanner');
  cy.intercept('POST', '**/storage/v1/object/photos/**', (req) => {
    backend.log.push(`upload ${decodeURIComponent(new URL(req.url).pathname).split('/object/photos/')[1]}`);
    req.reply({ Id: 'x', Key: 'photos/x' });
  }).as('upload');
  cy.intercept('DELETE', '**/storage/v1/object/photos', (req) => {
    backend.log.push(...req.body.prefixes.map((path: string) => `wis ${path}`));
    req.reply([]);
  }).as('remove');
  cy.intercept('POST', '**/storage/v1/object/sign/photos', (req) => {
    backend.signed.push(req.body.paths);
    req.reply(req.body.paths.map((path: string) => ({ path, signedURL: `/${backend.broken.includes(path) ? 'kapot' : 'goed'}/${path}`, error: null })));
  });
  cy.intercept('GET', '**/storage/v1/goed/**', { headers: { 'content-type': 'image/svg+xml' }, body: GREEN });
  cy.intercept('GET', '**/storage/v1/kapot/**', { statusCode: 400, body: '' }).as('broken');
  return backend;
}

/** Opent de app en logt in, in een taal en een weergave naar keuze. */
export function openApp({ language = 'nl', displayMode = 'normal' } = {}) {
  cy.viewport(360, 740);
  cy.visit('/login', {
    onBeforeLoad: (win) => {
      win.localStorage.setItem('bierapp.language', language);
      win.localStorage.setItem(DISPLAY_KEY, displayMode);
    },
  });
  cy.waitForHydration();
  get('email-input').type('test@voorbeeld.be');
  get('password-input').type('wachtwoord');
  get('login-button').click();
  get('home-week').should('exist');
}

/** De foto is echt geladen en staat in kleur. */
export function expectPhotoLoaded(testId: string) {
  get(testId).first().scrollIntoView().find('img').should(($image) => {
    expect($image.prop('naturalWidth'), `${testId} is geladen`).to.be.greaterThan(0);
  });
  get(testId).first().should('have.css', 'filter', 'none').and('have.css', 'opacity', '1');
}

/** Een nieuw pad: de eigen map en een uuid. */
export const NEW_PATH = new RegExp(`^${MY_ID}/[0-9a-f-]{36}\\.jpg$`);

/** De knoppen in de kaart zijn minstens 48 hoog en hebben een naam en een rol. */
export function expectGoodButtons(ids: string[]) {
  ids.forEach((id) => {
    get(id).should('have.attr', 'role', 'button').and('have.attr', 'aria-label').and('match', /\S/);
    get(id).invoke('outerHeight').should('be.gte', 48);
  });
}

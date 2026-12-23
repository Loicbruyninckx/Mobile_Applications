const USER_ID = '00000000-0000-4000-8000-000000000001';

export const FAKE_GROUPS = [
  { id: 'groep-a', name: 'Alfa' },
  { id: 'groep-b', name: 'Beta' },
];

const groupRows = FAKE_GROUPS.map((group) => ({
  ...group,
  invite_code: 'ABC234',
  created_by: USER_ID,
  created_at: '2026-01-01T12:00:00Z',
  group_members: [{ count: 1 }],
}));

/** Acht ratings bij hetzelfde café in Alfa. Zo is er een hotspot op Home en is elke lijst lang genoeg om te scrollen. */
function ratingRows() {
  return Array.from({ length: 8 }, (_, index) => ({
    id: `rating-${index}`,
    user_id: USER_ID,
    beer_id: 'bier',
    cafe_id: 'cafe',
    score: 4,
    review: `Review ${index}`,
    created_at: new Date(Date.now() - (index + 1) * 60 * 60 * 1000).toISOString(),
    beer: { id: 'bier', name: 'Testbier', style: 'Tripel', created_at: '2026-01-01T12:00:00Z' },
    cafe: { id: 'cafe', name: 'Testcafé', city: 'Leuven', created_at: '2026-01-01T12:00:00Z' },
    author: { username: 'test' },
    profile: { username: 'test' },
    rating_shares: [{ group_id: 'groep-a' }],
  }));
}

/** Bootst Supabase na, zodat een test geen account of internet nodig heeft en de database niet wijzigt (Story_002). */
export function stubBackend() {
  const user = { id: USER_ID, aud: 'authenticated', email: 'test@voorbeeld.be', user_metadata: { username: 'test' } };
  const profile = { id: USER_ID, username: 'test', created_at: '2026-01-01T12:00:00Z' };

  cy.intercept('**/rest/v1/**', { body: [] });
  cy.intercept('**/rest/v1/ratings*', (req) => req.reply(ratingRows()));
  cy.intercept('**/rest/v1/profiles*', (req) => {
    const wantsObject = String(req.headers.accept).includes('vnd.pgrst.object');
    req.reply(wantsObject ? profile : [profile]);
  });
  cy.intercept('**/rest/v1/group_members*', { body: [{ user_id: USER_ID, joined_at: '2026-01-01T12:00:00Z', profile }] });
  cy.intercept('**/rest/v1/groups*', (req) => {
    const id = String(req.query.id ?? '').replace('eq.', '');
    req.reply(id === '' ? groupRows : groupRows.filter((group) => group.id === id));
  });
  cy.intercept('**/auth/v1/user*', { body: user });
  cy.intercept('**/auth/v1/token*', {
    body: { access_token: 'nep.nep.nep', token_type: 'bearer', expires_in: 3600, refresh_token: 'nep', user },
  });
}

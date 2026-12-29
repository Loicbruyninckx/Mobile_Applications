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

const FAKE_CAFE = { id: 'cafe', name: 'Testcafé', city: 'Leuven', created_at: '2026-01-01T12:00:00Z' };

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
    cafe: FAKE_CAFE,
    author: { username: 'test' },
    profile: { username: 'test' },
    rating_shares: [{ group_id: 'groep-a' }],
  }));
}

interface FakeRow {
  id: string;
  created_at: string;
  rating_shares?: { group_id: string }[];
}

/** Leest de waarde van een filter zoals `eq.x` uit de vraag van de app. */
const filterValue = (query: Record<string, unknown>, column: string, operator: string) => {
  const value = String(query[column] ?? '');
  return value.startsWith(`${operator}.`) ? value.slice(operator.length + 1) : undefined;
};

/**
 * Beantwoordt een vraag naar ratings zoals de echte database: groepen, café, auteur, periode, cursor, volgorde en limiet (Story_022).
 * Zo merkt een test het als de app te veel, te weinig of dubbele ratings vraagt.
 */
export function selectRatings<T extends FakeRow>(rows: T[], query: Record<string, unknown>): T[] {
  const groupIds = filterValue(query, 'rating_shares.group_id', 'in')?.replace(/[()"]/g, '').split(',');
  const since = filterValue(query, 'created_at', 'gte');
  const afterId = filterValue(query, 'id', 'gt');
  const cursor = /^\(created_at\.lt\."([^"]+)",and\(created_at\.eq\."\1",id\.lt\."([^"]+)"\)\)$/.exec(String(query.or ?? ''));
  const columns = ['id', 'user_id', 'cafe_id', 'beer_id'].flatMap((column) => {
    const value = filterValue(query, column, 'eq');
    return value !== undefined ? [[column, value]] : [];
  });
  if (query.or !== undefined && !cursor) throw new Error(`Onbekende filter: ${String(query.or)}`);

  const newestFirst = (a: FakeRow, b: FakeRow) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id);
  const byId = (a: FakeRow, b: FakeRow) => a.id.localeCompare(b.id);
  return rows
    .map((row) => (groupIds !== undefined ? { ...row, rating_shares: row.rating_shares?.filter((share) => groupIds.includes(share.group_id)) } : row))
    .filter((row) => groupIds === undefined || (row.rating_shares?.length ?? 0) > 0)
    .filter((row) => columns.every(([column, value]) => Object.entries(row).some(([key, cell]) => key === column && cell === value)))
    .filter((row) => since === undefined || new Date(row.created_at) >= new Date(since))
    .filter((row) => afterId === undefined || row.id > afterId)
    .filter((row) => !cursor || row.created_at < cursor[1] || (row.created_at === cursor[1] && row.id < cursor[2]))
    .sort(String(query.order).startsWith('created_at') ? newestFirst : byId)
    .slice(0, Math.min(1000, Number(query.limit ?? 1000)));
}

/** Bootst Supabase na, zodat een test geen account of internet nodig heeft en de database niet wijzigt (Story_002). */
export function stubBackend() {
  // Dit account zag de uitleg al. Alleen `intro.cy.ts` test de eerste keer (Story_026).
  const user = { id: USER_ID, aud: 'authenticated', email: 'test@voorbeeld.be', user_metadata: { username: 'test', seen_intro: true } };
  const profile = { id: USER_ID, username: 'test', created_at: '2026-01-01T12:00:00Z' };

  cy.intercept('**/rest/v1/**', { body: [] });
  cy.intercept('**/rest/v1/ratings*', (req) => req.reply(selectRatings(ratingRows(), req.query)));
  // Alleen het café op id, voor het caféscherm. Zoeken vindt niets.
  cy.intercept('GET', '**/rest/v1/cafes*', (req) => req.reply(req.query.id === `eq.${FAKE_CAFE.id}` ? [FAKE_CAFE] : []));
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

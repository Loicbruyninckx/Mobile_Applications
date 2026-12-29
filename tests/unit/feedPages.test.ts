import { describe, expect, it } from 'vitest';
import type { FeedPage, HomeFeedRating } from '../../src/types/Feed';
import { appendPage, hasSameGroups, mergeRefreshed } from '../../src/utils/feedPages';

const rating = (id: string, authorName = 'oud'): HomeFeedRating => ({
  id, authorName, userId: 'u', beerId: 'b', score: 4, createdAt: '2026-01-01', groupIds: [], beer: { id: 'b', name: 'Bier', createdAt: '' },
});
const cursor = (id: string) => ({ createdAt: '2026-01-01', id });
/** Een stuk met deze ratings. Met `end` is er een volgend stuk. */
const page = (ids: string, end?: string, name?: string): FeedPage => ({
  ratings: [...ids].map((id) => rating(id, name)),
  nextCursor: end !== undefined ? cursor(end) : undefined,
});
const ids = ({ ratings }: FeedPage) => ratings.map(({ id }) => id).join('');

describe('Een ververst begin samenvoegen (Story_022, BR-77 en AC7)', () => {
  it('zonder oude lijst telt alleen het begin', () => {
    expect(mergeRefreshed(undefined, page('ab', 'b'))).toEqual(page('ab', 'b'));
  });

  it('een nieuwe rating bovenaan schuift niemand uit de lijst', () => {
    const merged = mergeRefreshed(page('bcde', 'e'), page('abcd', 'd', 'nieuw'));
    expect(ids(merged)).toBe('abcde');
    expect(merged.nextCursor).toEqual(cursor('e'));
    expect(merged.ratings.map(({ authorName }) => authorName)).toEqual(['nieuw', 'nieuw', 'nieuw', 'nieuw', 'oud']);
  });

  it('een verdwenen rating blijft niet staan', () => {
    expect(ids(mergeRefreshed(page('abcd', 'd'), page('acde', 'e')))).toBe('acde');
    expect(ids(mergeRefreshed(page('abcd', 'd'), page('ac')))).toBe('ac');
  });

  it('laadde de gebruiker intussen meer, dan blijft dat staan', () => {
    const merged = mergeRefreshed(page('abcdef'), page('abc', 'c'));
    expect(ids(merged)).toBe('abcdef');
    expect(merged.nextCursor).toBeUndefined();
  });

  it('meer nieuwe ratings dan er in het begin passen: geen gat, dus alleen het begin', () => {
    expect(mergeRefreshed(page('xyz', 'z'), page('abc', 'c'))).toEqual(page('abc', 'c'));
  });
});

describe('Horen twee feeds bij dezelfde groepen (review N69)', () => {
  it('de volgorde telt niet, een groep meer of minder wel', () => {
    expect(hasSameGroups(['a', 'b'], ['b', 'a'])).toBe(true);
    expect(hasSameGroups(['a'], ['a', 'b'])).toBe(false);
    expect(hasSameGroups(['a', 'b'], ['a'])).toBe(false);
    expect(hasSameGroups(['a'], ['b'])).toBe(false);
  });
});

describe('Het volgende stuk toevoegen (Story_022, BR-77)', () => {
  it('komt achteraan, zonder dubbels, met het nieuwe einde', () => {
    const next = appendPage(page('abc', 'c'), page('cde', 'e'));
    expect(ids(next)).toBe('abcde');
    expect(next.nextCursor).toEqual(cursor('e'));
  });

  it('is het laatste stuk binnen, dan is er geen volgend meer', () => {
    expect(appendPage(page('ab', 'b'), page('c')).nextCursor).toBeUndefined();
  });
});

import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getLikers, getLikes, saveLike } from '../../src/services/likeService';
import { MAX_ROWS } from '../../src/services/readAllRows';

type Call = [name: string, ...args: unknown[]];
interface Answer { data?: unknown[]; error?: { code: string }; hangs?: boolean }

const fake = vi.hoisted(() => ({ calls: [] as Call[][], answers: [] as Answer[], hasSession: true }));

vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Linking: {} }));
vi.mock('expo-crypto', () => ({}));
vi.mock('expo-image-picker', () => ({}));
vi.mock('expo-network', () => ({}));
vi.mock('expo-image-manipulator', () => ({}));
vi.mock('../../src/services/supabaseClient', () => {
  const from = (table: string) => {
    const calls: Call[] = [['from', table]];
    fake.calls.push(calls);
    const query: Record<string, unknown> = {};
    ['select', 'insert', 'delete', 'eq', 'in', 'gt', 'order', 'limit', 'abortSignal'].forEach((name) => {
      query[name] = (...args: unknown[]) => {
        calls.push([name, ...args]);
        return query;
      };
    });
    query.then = (resolve: (answer: Answer) => void) => {
      const answer = fake.answers.shift();
      if (answer?.hangs !== true) resolve({ data: [], ...answer });
    };
    return query;
  };
  const storage = { from: () => ({ createSignedUrls: async (paths: string[]) => ({ data: paths.map((path) => ({ path, signedUrl: `link:${path}` })) }) }) };
  const auth = { getSession: async () => ({ data: { session: fake.hasSession ? { user: { id: 'ik' } } : undefined } }) };
  return { supabase: { auth, from, storage } };
});

const like = (id: string, ratingId: string, userId: string) => ({ id, rating_id: ratingId, user_id: userId });

beforeEach(() => Object.assign(fake, { calls: [], answers: [], hasSession: true }));

describe('Likes tellen (Story_025, AC1)', () => {
  it('telt per rating, kent je eigen like, en geeft 0 voor een rating zonder likes', async () => {
    fake.answers = [{ data: [like('1', 'a', 'ik'), like('2', 'a', 'vriend'), like('3', 'b', 'vriend')] }];
    expect(Object.fromEntries(await getLikes(['a', 'b', 'c']))).toEqual({
      a: { count: 2, isMine: true },
      b: { count: 1, isMine: false },
      c: { count: 0, isMine: false },
    });
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]).toContainEqual(['in', 'rating_id', ['a', 'b', 'c']]);
  });

  it('telt ook voorbij de grens van 1000 rijen van Supabase', async () => {
    const many = Array.from({ length: MAX_ROWS }, (_, index) => like(String(index).padStart(4, '0'), 'a', `u${index}`));
    fake.answers = [{ data: many }, { data: [like('9999', 'a', 'ik')] }];
    expect((await getLikes(['a'])).get('a')).toEqual({ count: MAX_ROWS + 1, isMine: true });
    expect(fake.calls[1]).toContainEqual(['gt', 'id', '0999']);
  });

  it.each(['PGRST205', '42P01', '500'])('BR-87: gooit een fout bij %s, zodat er geen valse 0 staat', async (code) => {
    fake.answers = [{ error: { code } }];
    await expect(getLikes(['a'])).rejects.toThrow();
  });

  it('zonder sessie is het een fout, en geen 0', async () => {
    fake.hasSession = false;
    await expect(getLikes(['a'])).rejects.toThrow();
    expect(fake.calls).toEqual([]);
  });
});

describe('Een like bewaren (Story_025, AC1 tot AC3)', () => {
  it('voegt alleen je eigen like toe, en verwijdert alleen je eigen like', async () => {
    await saveLike('a', true);
    await saveLike('a', false);
    expect(fake.calls[0]).toContainEqual(['insert', { rating_id: 'a', user_id: 'ik' }]);
    expect(fake.calls[1]).toEqual([['from', 'rating_likes'], ['delete'], ['eq', 'rating_id', 'a'], ['eq', 'user_id', 'ik'], ['abortSignal', expect.any(AbortSignal)]]);
  });

  it.each([true, false])('review N76: antwoordt de server niet, dan breekt de app na 15 seconden af met de melding (like: %s)', async (isLiked) => {
    vi.useFakeTimers();
    fake.answers = [{ hangs: true }];
    const result = expect(saveLike('a', isLiked)).rejects.toMatchObject({ text: { key: 'errors.likeSave' } });
    await vi.advanceTimersByTimeAsync(14_999);
    const signal = fake.calls[0].find(([name]) => name === 'abortSignal')?.[1];
    expect(signal).toMatchObject({ aborted: false });
    await vi.advanceTimersByTimeAsync(1);
    expect(signal).toMatchObject({ aborted: true });
    await result;
    vi.useRealTimers();
  });

  it('BR-83: een dubbele like (23505) telt als gelukt', async () => {
    fake.answers = [{ error: { code: '23505' } }];
    await expect(saveLike('a', true)).resolves.toBeUndefined();
  });

  it.each(['42501', '23503', '500'])('een andere fout (%s) geeft de melding', async (code) => {
    fake.answers = [{ error: { code } }];
    await expect(saveLike('a', true)).rejects.toMatchObject({ text: { key: 'errors.likeSave' } });
  });
});

describe('Wie likete (Story_025, AC4)', () => {
  it('BR-86: de oudste eerst, en zonder leesbaar profiel is er geen naam', async () => {
    fake.answers = [{ data: [
      { id: '1', user_id: 'vreemd', created_at: '2026-12-28T12:00:00Z' },
      { id: '2', user_id: 'vriend', created_at: '2026-12-28T10:00:00Z', profile: { username: 'Vriend', avatar_url: 'v.jpg' } },
    ] }];
    expect(await getLikers('a')).toEqual([
      { userId: 'vriend', name: 'Vriend', avatarUri: 'link:v.jpg' },
      { userId: 'vreemd', name: undefined, avatarUri: undefined },
    ]);
  });

  it('een fout geeft de melding', async () => {
    fake.answers = [{ error: { code: '500' } }];
    await expect(getLikers('a')).rejects.toMatchObject({ text: { key: 'errors.likersLoad' } });
  });
});

describe('009_likes.sql', () => {
  const sql = readFileSync('supabase/migrations/009_likes.sql', 'utf8').replace(/--.*$/gm, '');

  it('maakt van (rating_id, user_id) geen primaire sleutel, anders weigert de API elke feed (PGRST201)', () => {
    expect(sql).toMatch(/unique \(rating_id, user_id\)/);
    expect(sql).not.toMatch(/primary key \(/);
  });

  it('is herhaalbaar, zet RLS aan en geeft geen recht om te wijzigen', () => {
    expect(sql).toMatch(/create table if not exists public\.rating_likes/);
    expect(sql).toMatch(/enable row level security/);
    expect(sql).toMatch(/revoke all on table public\.rating_likes from public, anon, authenticated/);
    expect(sql).not.toMatch(/for update|for all|grant all/);
    expect(sql.match(/create policy/g)).toHaveLength(sql.match(/drop policy if exists/g)?.length ?? 0);
  });
});

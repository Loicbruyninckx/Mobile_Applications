import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/i18n/AppError';
import { getLikes, saveLike } from '../../src/services/likeService';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useLikeStore } from '../../src/state/useLikeStore';
import type { RatingLikes } from '../../src/types/Like';

vi.mock('../../src/services/authService', () => ({}));
vi.mock('../../src/services/avatarService', () => ({}));
vi.mock('../../src/services/likeService', () => ({ LIKE_BATCH_SIZE: 20, getLikes: vi.fn(), saveLike: vi.fn() }));

/** Een antwoord dat de test zelf laat komen, wanneer hij wil. */
function later<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

const store = () => useLikeStore.getState();
const answer = (count: number, isMine = false) => new Map<string, RatingLikes>([['a', { count, isMine }]]);
const logIn = (id: string) => useAuthStore.setState({ user: { id, email: '', username: id, avatar: {} } });

beforeEach(async () => {
  vi.mocked(getLikes).mockReset();
  vi.mocked(saveLike).mockReset().mockResolvedValue();
  useAuthStore.setState({ user: undefined });
  logIn('ik');
  vi.mocked(getLikes).mockResolvedValueOnce(answer(2));
  await store().load(['a']);
});

describe('Likes in de store (Story_025)', () => {
  it('AC1: een tik telt meteen mee, en nog een tik haalt hem weg', async () => {
    const saved = later<void>();
    vi.mocked(saveLike).mockReturnValueOnce(saved.promise);
    const done = store().toggle('a');
    expect(store().likes.a).toEqual({ count: 3, isMine: true });
    saved.resolve();
    await done;
    await store().toggle('a');
    expect(store().likes.a).toEqual({ count: 2, isMine: false });
    expect(vi.mocked(saveLike).mock.calls).toEqual([['a', true], ['a', false]]);
  });

  it('AC2: tikken tijdens het bewaren doen niets', async () => {
    const saved = later<void>();
    vi.mocked(saveLike).mockReturnValueOnce(saved.promise);
    const done = store().toggle('a');
    await store().toggle('a');
    await store().toggle('a');
    expect(store().likes.a).toEqual({ count: 3, isMine: true });
    expect(saveLike).toHaveBeenCalledTimes(1);
    saved.resolve();
    await done;
  });

  it('AC3: mislukt het bewaren, dan springt het terug met een melding, en de volgende tik wist die', async () => {
    vi.mocked(saveLike).mockRejectedValueOnce(new AppError('errors.likeSave'));
    await store().toggle('a');
    expect(store().likes.a).toMatchObject({ count: 2, isMine: false, error: { key: 'errors.likeSave' } });
    await store().toggle('a');
    expect(store().likes.a).toEqual({ count: 3, isMine: true });
  });

  it('een laat antwoord van vóór of tijdens het bewaren zet een net gezet hartje niet terug', async () => {
    const [before, during] = [later<Map<string, RatingLikes>>(), later<Map<string, RatingLikes>>()];
    const saved = later<void>();
    vi.mocked(getLikes).mockReturnValueOnce(before.promise).mockReturnValueOnce(during.promise);
    vi.mocked(saveLike).mockReturnValueOnce(saved.promise);
    const loads = [store().load(['a'])];
    const done = store().toggle('a');
    loads.push(store().load(['a']));
    before.resolve(answer(2));
    await loads[0];
    expect(store().likes.a).toEqual({ count: 3, isMine: true });
    saved.resolve();
    await done;
    during.resolve(answer(2));
    await loads[1];
    expect(store().likes.a).toEqual({ count: 3, isMine: true });
  });

  it('een nieuwer antwoord wint van een ouder dat later komt', async () => {
    const old = later<Map<string, RatingLikes>>();
    vi.mocked(getLikes).mockReturnValueOnce(old.promise).mockResolvedValueOnce(answer(5));
    const first = store().load(['a']);
    await store().load(['a']);
    old.resolve(answer(1));
    await first;
    expect(store().likes.a?.count).toBe(5);
  });

  it('BR-87: mislukt het laden, dan blijft staan wat er stond en komt er geen fout', async () => {
    vi.mocked(getLikes).mockRejectedValue(new Error('PGRST205'));
    await expect(store().load(['a', 'b'])).resolves.toBeUndefined();
    expect(store().likes).toEqual({ a: { count: 2, isMine: false } });
    await store().toggle('b');
    expect(saveLike).not.toHaveBeenCalled();
  });

  it('vraagt likes per 20, en een stuk dat mislukt houdt de andere niet tegen', async () => {
    const ids = Array.from({ length: 41 }, (_, index) => `r${index}`);
    vi.mocked(getLikes).mockReset().mockRejectedValueOnce(new Error('stuk'));
    vi.mocked(getLikes).mockImplementation(async (batch) => new Map(batch.map((id) => [id, { count: 1, isMine: false }])));
    await store().load(ids);
    expect(vi.mocked(getLikes).mock.calls.map(([batch]) => batch.length)).toEqual([20, 20, 1]);
    expect(store().likes.r0).toBeUndefined();
    expect(store().likes.r40).toEqual({ count: 1, isMine: false });
  });

  it('een ander account begint zonder hartjes, en een laat antwoord van het vorige telt niet', async () => {
    const [load, saved] = [later<Map<string, RatingLikes>>(), later<void>()];
    vi.mocked(getLikes).mockReturnValueOnce(load.promise);
    vi.mocked(saveLike).mockReturnValueOnce(saved.promise);
    const pending = [store().toggle('a'), store().load(['b'])];
    logIn('ander');
    expect(store().likes).toEqual({});
    load.resolve(new Map([['b', { count: 1, isMine: true }]]));
    saved.reject(new Error('weg'));
    await Promise.all(pending);
    expect(store().likes).toEqual({});
  });
});

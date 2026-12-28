import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hasSeenIntro, markIntroSeen } from '../../src/services/authService';

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), getSession: vi.fn(), updateUser: vi.fn() }));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('../../src/services/supabaseClient', () => ({ removeStoredSession: vi.fn(), supabase: { auth: mocks } }));

const answerWith = (user_metadata: object) => mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1', user_metadata } } });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updateUser.mockResolvedValue({});
});

describe('De uitleg per account (Story_026, BR-88)', () => {
  it.each([
    ['een nieuw account', { username: 'loic' }, false],
    ['een account dat ze zag', { username: 'loic', seen_intro: true }, true],
    ['een onverwachte waarde', { seen_intro: 'ja' }, false],
  ])('%s', async (_name, metadata, expected) => {
    answerWith(metadata);
    await expect(hasSeenIntro()).resolves.toBe(expected);
    // De bewaarde sessie kan verouderd zijn, dus die telt niet.
    expect(mocks.getSession).not.toHaveBeenCalled();
  });

  it('BR-89: zonder antwoord is het een fout, en geen "nog niet gezien"', async () => {
    mocks.getUser.mockResolvedValue({ data: {}, error: { code: 'x' } });
    await expect(hasSeenIntro()).rejects.toThrow();
  });

  it('bewaart alleen dit ene gegeven, zodat de gebruikersnaam in de metadata blijft staan', async () => {
    await markIntroSeen();
    expect(mocks.updateUser.mock.calls).toEqual([[{ data: { seen_intro: true } }]]);
  });

  it('AC3: een mislukte bewaring is een fout voor wie ze oproept', async () => {
    mocks.updateUser.mockResolvedValue({ error: { code: 'x' } });
    await expect(markIntroSeen()).rejects.toThrow();
  });
});

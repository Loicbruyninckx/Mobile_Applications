import { beforeEach, describe, expect, it, vi } from 'vitest';
import { register, updateUsername } from '../../src/services/authService';

const LENGTH_ERROR = 'Je gebruikersnaam moet 3 tot 30 tekens lang zijn.';

const mocks = vi.hoisted(() => ({ update: vi.fn(), updateUser: vi.fn(), signUp: vi.fn() }));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('../../src/services/supabaseClient', () => ({
  removeStoredSession: vi.fn(),
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }),
      signUp: mocks.signUp,
      updateUser: mocks.updateUser,
    },
    from: () => ({
      update: (values: unknown) => {
        mocks.update(values);
        return { eq: () => ({ select: () => ({ single: async () => ({}) }) }) };
      },
    }),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updateUser.mockResolvedValue({});
  // Zonder sessie, zoals Supabase antwoordt als e-mailbevestiging aan staat.
  mocks.signUp.mockResolvedValue({ data: { user: { id: 'u1' } } });
});

describe('lengtecontrole van de gebruikersnaam (Story_008, BR-27)', () => {
  it.each([
    ['3 tekens', 'abc', 'abc'],
    ['30 tekens', 'a'.repeat(30), 'a'.repeat(30)],
    ['spaties rond de naam', '  Loïc  ', 'Loïc'],
    ['30 tekens met spaties errond', ` ${'a'.repeat(30)} `, 'a'.repeat(30)],
    ['3 emoji', '🍺🍺🍺', '🍺🍺🍺'],
    ['30 emoji', '🍺'.repeat(30), '🍺'.repeat(30)],
  ])('aanvaardt %s', async (_label, input, saved) => {
    await expect(updateUsername(input)).resolves.toBe(saved);
    expect(mocks.update).toHaveBeenCalledWith({ username: saved });
  });

  const INVALID = [
    ['leeg', ''],
    ['alleen spaties', '     '],
    ['2 tekens', 'ab'],
    ['2 tekens met spaties errond', '  ab  '],
    ['31 tekens', 'a'.repeat(31)],
    ['2 emoji', '🍺🍺'],
    ['31 emoji', '🍺'.repeat(31)],
  ];

  it.each(INVALID)('weigert %s bij wijzigen, zonder iets te bewaren', async (_label, input) => {
    await expect(updateUsername(input)).rejects.toThrow(LENGTH_ERROR);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it.each(INVALID)('weigert %s bij registreren, zonder account te maken', async (_label, input) => {
    await expect(register('nieuw@voorbeeld.be', 'geheim123', input)).rejects.toThrow(LENGTH_ERROR);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it('stuurt een geldige naam zonder spaties mee, en zegt het als je e-mail nog bevestigd moet worden', async () => {
    await expect(register(' nieuw@voorbeeld.be ', 'geheim123', ' abc ')).rejects.toThrow('Bevestig eerst je e-mailadres');
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: 'nieuw@voorbeeld.be',
      password: 'geheim123',
      options: { data: { username: 'abc' } },
    });
  });
});

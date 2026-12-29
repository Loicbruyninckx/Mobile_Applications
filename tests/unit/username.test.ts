import { beforeEach, describe, expect, it, vi } from 'vitest';
import { login, register, updateUsername } from '../../src/services/authService';

const LENGTH_ERROR = 'Je gebruikersnaam moet 3 tot 30 tekens lang zijn.';

const mocks = vi.hoisted(() => ({ update: vi.fn(), saveMetadata: vi.fn(), signUp: vi.fn(), signIn: vi.fn(), rpc: vi.fn() }));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('../../src/services/userMetadata', () => ({ saveUserMetadata: mocks.saveMetadata }));
vi.mock('../../src/services/supabaseClient', () => ({
  removeStoredSession: vi.fn(),
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { access_token: 't', user: { id: 'u1' } } } }),
      signInWithPassword: mocks.signIn,
      signUp: mocks.signUp,
    },
    rpc: mocks.rpc,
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
  mocks.saveMetadata.mockResolvedValue(undefined);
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
    expect(mocks.saveMetadata).not.toHaveBeenCalled();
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

describe('melding na een mislukte registratie (Story_008, BR-28)', () => {
  const TAKEN_ERROR = 'Deze gebruikersnaam is al in gebruik.';
  const REGISTER_ERROR = 'Registreren is mislukt. Probeer opnieuw.';
  const GENERAL_ERROR = 'Er ging iets mis. Controleer je internetverbinding en probeer opnieuw.';
  const tryRegister = () => register('nieuw@voorbeeld.be', 'geheim123', ' Cataline_BR ');

  // Bij HTTP 500 laat supabase-js de code weg. Beide vormen zijn dezelfde fout van de server.
  describe.each([
    ['met de code unexpected_failure', { code: 'unexpected_failure', status: 422 }],
    ['met status 500 zonder code', { status: 500 }],
  ])('%s', (_label, error) => {
    it.each([
      ['naam bezet', { data: true }, TAKEN_ERROR],
      ['naam vrij', { data: false }, REGISTER_ERROR],
      ['controle mislukt', { data: null, error: { message: 'x' } }, REGISTER_ERROR],
    ])('%s', async (_case, answer, message) => {
      mocks.signUp.mockResolvedValue({ data: {}, error });
      mocks.rpc.mockResolvedValue(answer);
      await expect(tryRegister()).rejects.toThrow(message);
      expect(mocks.rpc.mock.calls).toEqual([['is_username_taken', { candidate: 'Cataline_BR' }]]);
    });
  });

  it.each([
    ['een bestaand e-mailadres', { code: 'user_already_exists', status: 422 }, 'Er bestaat al een account met dit e-mailadres.'],
    ['geen verbinding', { status: 0 }, GENERAL_ERROR],
    ['een onbereikbare server', { status: 503 }, GENERAL_ERROR],
  ])('controleert de naam niet bij %s', async (_label, error, message) => {
    mocks.signUp.mockResolvedValue({ data: {}, error });
    await expect(tryRegister()).rejects.toThrow(message);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('controleert de naam niet als registreren lukt tot aan de bevestiging', async () => {
    await expect(tryRegister()).rejects.toThrow('Bevestig eerst je e-mailadres');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('heeft het bij inloggen nooit over een bezette naam', async () => {
    mocks.signIn.mockResolvedValue({ data: {}, error: { code: 'unexpected_failure', status: 422 } });
    await expect(login('test@voorbeeld.be', 'geheim123')).rejects.toThrow(GENERAL_ERROR);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});

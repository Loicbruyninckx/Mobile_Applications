import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useRegisterFormStore } from '../../src/state/useRegisterFormStore';

const services = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn() }));
vi.mock('../../src/services/authService', () => services);
vi.mock('../../src/services/avatarService', () => ({}));

const EMPTY = { username: '', email: '', password: '', hasConsent: false };
const FILLED = { username: 'nieuw', email: 'nieuw@voorbeeld.be', password: 'geheim123', hasConsent: true };
const USER = { id: '1', email: 'nieuw@voorbeeld.be', username: 'nieuw', avatar: {} };
const form = () => useRegisterFormStore.getState();

afterEach(() => {
  useAuthStore.setState({ user: undefined, isAuthenticated: false });
  form().clear();
});

/** Story_012: de waarden blijven in het geheugen tot ze gewist moeten worden (BR-43 en BR-44). */
describe('het formulier van registreren', () => {
  it('begint leeg, met het vinkje uit', () => {
    expect(form()).toMatchObject(EMPTY);
  });

  it('past één veld aan en laat de rest staan', () => {
    form().setValues(FILLED);
    form().setValues({ email: 'ander@voorbeeld.be' });
    expect(form()).toMatchObject({ ...FILLED, email: 'ander@voorbeeld.be' });
  });

  it('is leeg na clear', () => {
    form().setValues(FILLED);
    form().clear();
    expect(form()).toMatchObject(EMPTY);
  });

  it('is leeg na geslaagd registreren en na geslaagd inloggen', async () => {
    services.register.mockResolvedValue(USER);
    services.login.mockResolvedValue(USER);
    form().setValues(FILLED);
    await useAuthStore.getState().register('a', 'b', 'c');
    expect(form()).toMatchObject(EMPTY);

    useAuthStore.setState({ isAuthenticated: false });
    form().setValues(FILLED);
    await useAuthStore.getState().login('a', 'b');
    expect(form()).toMatchObject(EMPTY);
  });

  it('blijft staan als registreren mislukt', async () => {
    services.register.mockRejectedValue(new Error('bezet'));
    form().setValues(FILLED);
    await expect(useAuthStore.getState().register('a', 'b', 'c')).rejects.toThrow('bezet');
    expect(form()).toMatchObject(FILLED);
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../../src/state/useAuthStore';
import type { StoredPhoto } from '../../src/types/Photo';

const avatarService = vi.hoisted(() => ({ getMyAvatar: vi.fn(), saveMyAvatar: vi.fn(), removeMyAvatar: vi.fn() }));
vi.mock('../../src/services/avatarService', () => avatarService);
vi.mock('../../src/services/authService', () => ({ updateUsername: async (name: string) => name }));

const OLD: StoredPhoto = { path: 'u1/oud.jpg', uri: 'link:oud' };
const NEW: StoredPhoto = { path: 'u1/nieuw.jpg', uri: 'link:nieuw' };
const user = (id: string, avatar: StoredPhoto) => ({ id, email: `${id}@test.be`, username: id, avatar });
const store = () => useAuthStore.getState();

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: user('u1', OLD), isAuthenticated: true });
});

/** Een laat antwoord mag nooit een net gewijzigde foto terugzetten (Story_016, AC1 en AC3). */
describe('de profielfoto in de store (Story_016)', () => {
  it('bewaren toont de nieuwe foto, en een lading die al liep zet de oude niet terug', async () => {
    const finishLoad = store().startAvatarLoad();
    avatarService.saveMyAvatar.mockResolvedValue(NEW);
    await store().saveAvatar('file:///x.jpg');
    finishLoad(OLD);
    expect(store().user?.avatar).toEqual(NEW);
  });

  it('een lading die begint tijdens het bewaren, telt ook niet', async () => {
    let finishSave = (_: StoredPhoto) => {};
    avatarService.saveMyAvatar.mockReturnValue(new Promise<StoredPhoto>((resolve) => (finishSave = resolve)));
    const saving = store().saveAvatar('file:///x.jpg');
    const finishLoad = store().startAvatarLoad();
    finishSave(NEW);
    await saving;
    finishLoad(OLD);
    expect(store().user?.avatar).toEqual(NEW);
  });

  it('verwijderen toont de letter, ook na een laat antwoord', async () => {
    const finishLoad = store().startAvatarLoad();
    await store().removeAvatar();
    finishLoad(OLD);
    expect(store().user?.avatar).toEqual({});
  });

  it('een lading na het bewaren telt wel', async () => {
    avatarService.saveMyAvatar.mockResolvedValue(OLD);
    await store().saveAvatar('x');
    store().startAvatarLoad()(NEW);
    expect(store().user?.avatar).toEqual(NEW);
  });

  it('mislukt het bewaren of verwijderen, dan blijft de oude foto en gaat de fout door', async () => {
    avatarService.saveMyAvatar.mockRejectedValue(new Error('x'));
    avatarService.removeMyAvatar.mockRejectedValueOnce(new Error('x'));
    await expect(store().saveAvatar('x')).rejects.toThrow('x');
    await expect(store().removeAvatar()).rejects.toThrow('x');
    expect(store().user?.avatar).toEqual(OLD);
  });

  it('een antwoord voor een vorige gebruiker komt niet bij de volgende', async () => {
    const finishLoad = store().startAvatarLoad();
    useAuthStore.setState({ user: user('u2', {}) });
    finishLoad(OLD);
    expect(store().user).toEqual(user('u2', {}));

    useAuthStore.setState({ user: user('u1', {}) });
    avatarService.saveMyAvatar.mockImplementation(async () => {
      useAuthStore.setState({ user: user('u2', {}) });
      return NEW;
    });
    await store().saveAvatar('x');
    expect(store().user).toEqual(user('u2', {}));
  });

  it('mislukt alleen de link, dan blijft de vorige link van dezelfde foto', () => {
    store().startAvatarLoad()({ path: OLD.path });
    expect(store().user?.avatar).toEqual(OLD);
    store().startAvatarLoad()({ path: NEW.path });
    expect(store().user?.avatar).toEqual({ path: NEW.path, uri: undefined });
  });

  it('laden dat mislukt verandert niets en gooit geen fout', async () => {
    avatarService.getMyAvatar.mockRejectedValue(new Error('offline'));
    await store().loadAvatar();
    expect(store().user?.avatar).toEqual(OLD);
  });

  it('de naam wijzigen houdt de foto', async () => {
    await store().updateUsername('nieuw');
    expect(store().user).toEqual({ ...user('u1', OLD), username: 'nieuw' });
  });

  it('een late nieuwe naam komt niet bij wie intussen inlogde (review N78)', async () => {
    const saved = store().updateUsername('nieuw');
    useAuthStore.setState({ user: user('u2', OLD) });
    await saved;
    expect(store().user?.username).toBe('u2');
  });
});

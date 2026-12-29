import { create } from 'zustand';
import {
  getCurrentUser,
  login as loginService,
  logout as logoutService,
  onSessionRefreshed,
  onSignedOut,
  register as registerService,
  updateUsername as updateUsernameService,
} from '../services/authService';
import { getMyAvatar, removeMyAvatar, saveMyAvatar } from '../services/avatarService';
import type { StoredPhoto } from '../types/Photo';
import type { User } from '../types/User';

interface AuthState {
  user?: User;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string) => Promise<void>;
  updateUsername: (username: string) => Promise<void>;
  startAvatarLoad: () => (avatar: StoredPhoto) => void;
  loadAvatar: () => Promise<void>;
  saveAvatar: (uri: string) => Promise<void>;
  removeAvatar: () => Promise<void>;
  logout: () => Promise<void>;
  clearUser: () => void;
}

let stopListening: (() => void) | undefined;

/** Gaat omhoog telkens als de gebruiker zijn profielfoto wijzigt. Zo herkent de store een antwoord dat te laat komt (Story_016). */
let avatarVersion = 0;

/** Zet de profielfoto van deze gebruiker, behalve als er intussen iemand anders ingelogd is. */
function setAvatar(userId: string | undefined, avatar: StoredPhoto): void {
  useAuthStore.setState(({ user }) => (user !== undefined && user.id === userId ? { user: { ...user, avatar } } : {}));
}

/**
 * Logt de gebruiker opnieuw in als Supabase zijn sessie later toch kon vernieuwen (Story_001, AC5).
 * Doet niets als er al iemand ingelogd is, ook als dat tijdens het laden gebeurde.
 */
async function restoreUser(): Promise<void> {
  if (useAuthStore.getState().isAuthenticated) return;
  try {
    const user = await getCurrentUser();
    if (user !== undefined && !useAuthStore.getState().isAuthenticated) {
      useAuthStore.setState({ user, isAuthenticated: true });
    }
  } catch {
    // De gebruiker blijft op het loginscherm en kan daar gewoon inloggen.
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: undefined,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  init: async () => {
    if (get().isInitialized) return;

    stopListening?.();
    const stopSignedOut = onSignedOut(() => set({ user: undefined, isAuthenticated: false }));
    const stopRefreshed = onSessionRefreshed(restoreUser);
    stopListening = () => {
      stopSignedOut();
      stopRefreshed();
    };

    try {
      const user = await getCurrentUser();
      set({ user, isAuthenticated: user !== undefined, isInitialized: true });
    } catch {
      set({ user: undefined, isAuthenticated: false, isInitialized: true });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const user = await loginService(email, password);
      set({ user, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (email, password, username) => {
    set({ isLoading: true });
    try {
      const user = await registerService(email, password, username);
      set({ user, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Bewaart de nieuwe naam en toont ze meteen in de hele app. Bij een fout blijft de oude naam (Story_008, AC1, AC3 en AC4).
   * Logde intussen iemand anders in, dan houdt die zijn eigen naam (review N78).
   */
  updateUsername: async (username) => {
    const userId = get().user?.id;
    const savedUsername = await updateUsernameService(username);
    set(({ user }) => (user !== undefined && user.id === userId ? { user: { ...user, username: savedUsername } } : {}));
  },

  /**
   * Roep dit op vóór een scherm de profielfoto laadt, en geef het resultaat aan de functie die je terugkrijgt (Story_016, AC1).
   * Wijzigde de gebruiker intussen zijn foto of logde iemand anders in, dan telt het late antwoord niet.
   * Zo zet geen enkel scherm een oude foto terug. Mislukte alleen de link, dan blijft de vorige link van dezelfde foto.
   */
  startAvatarLoad: () => {
    const version = avatarVersion;
    const userId = get().user?.id;
    return (avatar) => {
      if (version !== avatarVersion) return;
      const current = get().user?.avatar;
      const previousUri = current !== undefined && current.path === avatar.path ? current.uri : undefined;
      setAvatar(userId, { ...avatar, uri: avatar.uri ?? previousUri });
    };
  },

  /** Laadt de eigen profielfoto voor Profiel. Mislukt dat, dan blijft staan wat er stond: de letter of de vorige foto (Story_016, BR-61). */
  loadAvatar: async () => {
    const finish = get().startAvatarLoad();
    try {
      finish(await getMyAvatar());
    } catch {
      // Geen melding: de letter volstaat.
    }
  },

  /** Bewaart een nieuwe profielfoto en toont ze in de hele app. Bij een fout blijft de vorige staan (Story_016, AC1 en AC4). */
  saveAvatar: async (uri) => {
    const userId = get().user?.id;
    const avatar = await saveMyAvatar(uri);
    avatarVersion += 1;
    setAvatar(userId, avatar);
  },

  /** Verwijdert de profielfoto. Overal staat dan weer de letter (Story_016, AC3). */
  removeAvatar: async () => {
    const userId = get().user?.id;
    await removeMyAvatar();
    avatarVersion += 1;
    setAvatar(userId, {});
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await logoutService();
      set({ user: undefined, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  /** Toont het loginscherm nadat het account verwijderd is, ook als Supabase het uitloggen niet meldde (Story_009, AC3). */
  clearUser: () => set({ user: undefined, isAuthenticated: false }),
}));

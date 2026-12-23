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
  logout: () => Promise<void>;
  clearUser: () => void;
}

let stopListening: (() => void) | undefined;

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

  /** Bewaart de nieuwe naam en toont ze meteen in de hele app. Bij een fout blijft de oude naam (Story_008, AC1, AC3 en AC4). */
  updateUsername: async (username) => {
    const savedUsername = await updateUsernameService(username);
    set(({ user }) => ({ user: user !== undefined ? { ...user, username: savedUsername } : undefined }));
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

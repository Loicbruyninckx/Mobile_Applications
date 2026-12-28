import { create } from 'zustand';
import type { Message } from '../i18n';

export interface RatingToast {
  /** Wie de rating postte. Een ander account op hetzelfde toestel ziet de melding niet (review N70). */
  userId: string;
  message: Message;
  emoji?: string;
  variant: 'success' | 'error';
}

interface RatingToastState {
  toast?: RatingToast;
  /** Zet de melding klaar voor Home. */
  show: (toast: RatingToast) => void;
  /** Haalt de melding weg, maar niet als er intussen een nieuwe staat. */
  clear: (toast: RatingToast) => void;
}

/**
 * Geeft de melding na het posten door van Toevoegen aan Home (Story_019, AC1 en AC2).
 * Ze staat alleen in het geheugen en niet in de URL, anders komt ze terug na het herladen van de pagina (AC5).
 */
export const useRatingToastStore = create<RatingToastState>((set) => ({
  show: (toast) => set({ toast }),
  clear: (toast) => set((state) => (state.toast === toast ? { toast: undefined } : state)),
}));

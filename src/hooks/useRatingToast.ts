import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuthStore } from '../state/useAuthStore';
import { useRatingToastStore, type RatingToast } from '../state/useRatingToastStore';

const VISIBLE_MS = 3000;

/**
 * Geeft de melding na het posten, 3 seconden lang (Story_019, AC1 en AC2).
 * Gaat de gebruiker eerder weg, dan is ze ook weg. Zo komt ze niet terug bij een volgend bezoek (AC5).
 * De melding van een ander account telt niet (review N70).
 *
 * @param onShow Wordt opgeroepen als er een nieuwe melding staat. Moet stabiel zijn (`useCallback`).
 */
export function useRatingToast(onShow: () => void): RatingToast | undefined {
  const userId = useAuthStore((state) => state.user?.id);
  const toast = useRatingToastStore((state) => (state.toast?.userId === userId ? state.toast : undefined));
  const clear = useRatingToastStore((state) => state.clear);

  useFocusEffect(
    useCallback(() => {
      if (toast === undefined) return;
      onShow();
      const timer = setTimeout(() => clear(toast), VISIBLE_MS);
      return () => {
        clearTimeout(timer);
        clear(toast);
      };
    }, [toast, clear, onShow]),
  );

  return toast;
}

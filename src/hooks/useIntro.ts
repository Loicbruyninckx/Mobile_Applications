import { useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { hasSeenIntro, markIntroSeen } from '../services/authService';
import { useAuthStore } from '../state/useAuthStore';
import { useNetwork } from './useNetwork';

/**
 * De accounts die de uitleg sinds de start van de app al zagen. Mislukt het bewaren, dan komt ze zo pas bij een volgende
 * start terug (Story_026, AC3). Per account, want een ander account op hetzelfde toestel krijgt zijn eigen uitleg (BR-88).
 */
const settledUserIds = new Set<string>();

/**
 * Opent vanaf Home één keer per account de uitleg (Story_026, AC1). Tot Supabase antwoordt, staat Home er gewoon.
 * Lukt de vraag niet, dan gebeurt er niets en probeert Home het bij een volgend bezoek opnieuw (BR-89).
 * Ging de gebruiker intussen naar een ander scherm, dan stoort de app hem daar niet.
 */
export function useShowIntroOnce(): void {
  const userId = useAuthStore((state) => state.user?.id);
  const { reconnectCount } = useNetwork();

  useFocusEffect(
    useCallback(() => {
      if (userId === undefined || settledUserIds.has(userId)) return;
      let isOnHome = true;
      hasSeenIntro()
        .then((hasSeen) => {
          if (hasSeen) settledUserIds.add(userId);
          else if (isOnHome) router.navigate('/uitleg');
        })
        .catch(() => {
          // Niet geweten is geen fout voor de gebruiker.
        });
      return () => {
        isOnHome = false;
      };
      // Met een nieuwe verbinding vraagt Home het opnieuw.
    }, [userId, reconnectCount]),
  );
}

/**
 * Bewaart dat de uitleg gezien is zodra ze uit beeld gaat: met een knop, met de Android-terugknop of met de browser (Story_026, AC2).
 * Dat gebeurt op de achtergrond. Mislukt het, dan merkt de gebruiker niets (AC3).
 */
export function useMarkIntroSeen(isFirstTime: boolean): void {
  const userId = useAuthStore((state) => state.user?.id);

  useFocusEffect(
    useCallback(() => {
      if (!isFirstTime || userId === undefined) return;
      settledUserIds.add(userId);
      return () => {
        // Logde de gebruiker intussen uit, dan is er niets meer te bewaren.
        if (useAuthStore.getState().user?.id === userId) markIntroSeen().catch(() => {});
      };
    }, [isFirstTime, userId]),
  );
}

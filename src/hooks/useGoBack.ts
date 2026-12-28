import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

/** Gaat naar het vorige scherm, of naar Home als er geen is, bijvoorbeeld na het openen van een link. */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.navigate('/');
}

/**
 * Geeft de functie voor de terugknop van een scherm dat je vanaf verschillende plaatsen opent (Story_021, AC5).
 * De Android-terugknop doet hetzelfde. Op web doet dat deel niets.
 */
export function useGoBack(): () => void {
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, []),
  );
  return goBack;
}

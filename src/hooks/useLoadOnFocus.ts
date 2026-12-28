import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useNetwork } from './useNetwork';

/**
 * Laadt een scherm als het in beeld komt, en één keer opnieuw als de verbinding terug is (Story_007, AC2, BR-26).
 * Een scherm dat niet in beeld is, laadt pas als de gebruiker ernaartoe gaat. Zo zijn er geen dubbele verzoeken.
 *
 * @param load Moet stabiel zijn (`useCallback`), anders laadt het scherm bij elke render.
 */
export function useLoadOnFocus(load: () => void): void {
  const { reconnectCount } = useNetwork();

  // reconnectCount maakt een nieuwe callback als de verbinding terug is. Daardoor laadt het zichtbare scherm opnieuw.
  // De accolades zijn nodig: geeft `load` een Promise terug, dan meldt useFocusEffect dat anders als fout (review N64).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, reconnectCount]),
  );
}

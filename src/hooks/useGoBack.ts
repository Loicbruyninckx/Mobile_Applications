import { useCallback } from 'react';
import { useFocusEffect, type Href } from 'expo-router';
import { goBackOr, leaveApp, onAndroidBack } from '../utils/backNavigation';

/**
 * Geeft de functie voor de terugknop van een scherm. De Android-terugknop doet hetzelfde zolang het scherm in beeld is.
 * Elk scherm met een terugknop gebruikt deze hook, zodat "terug" overal hetzelfde betekent (Story_021 AC5, review N68).
 *
 * @param parent Het scherm dat opent als er geen vorig scherm is.
 */
export function useGoBack(parent: Href = '/'): () => void {
  const goBack = useCallback(() => goBackOr(parent), [parent]);
  useFocusEffect(useCallback(() => onAndroidBack(goBack), [goBack]));
  return goBack;
}

/** Laat de Android-terugknop de app verlaten zolang dit scherm in beeld is. Alleen voor Home (review N68). */
export function useLeaveAppOnBack() {
  useFocusEffect(useCallback(() => onAndroidBack(leaveApp), []));
}

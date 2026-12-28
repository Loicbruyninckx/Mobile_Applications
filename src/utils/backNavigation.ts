import { BackHandler } from 'react-native';
import { router, type Href } from 'expo-router';

/** De tabs onthouden elk bezocht scherm één keer, in volgorde. Terug gaat dus naar het vorige scherm en niet altijd naar Home (Story_021, AC5). */
export const TAB_BACK_BEHAVIOR = 'history';

/**
 * Gaat naar het vorige scherm. Is er geen, bijvoorbeeld na het openen van een link, dan opent `parent` (Story_021, AC5).
 * Gebruik voor een terugknop nooit `navigate`: dat gaat vooruit, en dan komt dit scherm bij de volgende keer terug weer open (review N68).
 * `replace` zet binnen een Stack het bovenliggende scherm in de plaats, om dezelfde reden.
 */
export function goBackOr(parent: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(parent);
}

/** Verlaat de app met de Android-terugknop. Home is het eerste scherm, dus daar is "terug" altijd weg (review N68). */
export function leaveApp() {
  BackHandler.exitApp();
}

/** Laat de Android-terugknop deze functie uitvoeren tot je de teruggekregen functie oproept. Op web doet dit niets. */
export function onAndroidBack(handle: () => void): () => void {
  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    handle();
    return true;
  });
  return () => subscription.remove();
}

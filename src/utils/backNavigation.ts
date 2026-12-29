import { BackHandler } from 'react-native';
import { router } from 'expo-router';

/** De tabs onthouden elk bezocht scherm één keer, in volgorde. Terug gaat dus naar het vorige scherm en niet altijd naar Home (Story_021, AC5). */
export const TAB_BACK_BEHAVIOR = 'history';

/**
 * Gaat naar het vorige scherm. Is er geen, bijvoorbeeld na het openen van een link, dan opent Home (Story_021, AC5).
 * Gebruik voor een terugknop nooit `navigate`: dat gaat vooruit, en dan komt dit scherm bij de volgende keer terug weer open (review N68).
 * Altijd Home, ook vanuit Instellingen: alleen daar verlaat de volgende keer terug de app. Een andere tab geeft een lus (review N74).
 */
export function goBackOrHome() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Gaat van een scherm in `groepen/` naar de lijst met groepen (Story_002, AC4 en Story_006).
 * Niet met `back`: na het verversen van een groep op web kent de Stack de lijst niet, en `back` springt dan naar een andere tab (review N72).
 */
export function backToGroups() {
  router.dismissTo('/groepen');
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

import { useEffect, useRef, type RefObject } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, type Text, type View } from 'react-native';

/** Android tekent een nieuw scherm eerst. Zonder deze korte wachttijd kan de focus verloren gaan. */
const FOCUS_DELAY_MS = 100;

/** Zet de focus op web. Een gewone tekst kan die pas krijgen met een `tabindex`. */
function focusOnWeb(element: unknown): void {
  if (!(element instanceof HTMLElement)) return;
  if (element.tabIndex < 0) element.setAttribute('tabindex', '-1');
  element.focus();
}

/** Zet de focus op een element: op web de focus van het toetsenbord, op een toestel die van de schermlezer. Geeft op een toestel de wachttijd terug, om te kunnen stoppen. */
export function moveFocus(ref: RefObject<Text | View>): ReturnType<typeof setTimeout> | undefined {
  if (Platform.OS === 'web') {
    focusOnWeb(ref.current);
    return undefined;
  }
  return setTimeout(() => {
    const node = findNodeHandle(ref.current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  }, FOCUS_DELAY_MS);
}

/**
 * Zet de schermlezer op een tekst zodra die verschijnt (Story_009, design "Toegankelijkheid").
 * Doet niets als `enabled` uit staat. Geef de ref die je terugkrijgt aan de tekst.
 */
export function useScreenReaderFocus(enabled: boolean) {
  // React verplicht `null` als beginwaarde van een ref naar een element.
  const ref = useRef<Text>(null);

  useEffect(() => {
    if (!enabled) return;
    const timer = moveFocus(ref);
    return () => clearTimeout(timer);
  }, [enabled]);

  return ref;
}

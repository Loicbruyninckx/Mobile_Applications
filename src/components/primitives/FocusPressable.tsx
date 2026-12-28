import { useState, type RefObject } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import { useIsHighContrast } from '../../hooks/useTheme';
import { spacebarPress } from '../../utils/spacebarPress';
import { FocusRing } from './FocusRing';

interface FocusPressableProps extends Omit<PressableProps, 'children' | 'onPress' | 'onFocus' | 'onBlur'> {
  /** Een functie krijgt de focusrand en legt hem zelf op de juiste plaats, bijvoorbeeld rond de ronde knop. */
  children?: React.ReactNode | ((ring: React.ReactNode) => React.ReactNode);
  onPress: () => void;
  /** De ronding van de focusrand. Neem de ronding van het element zelf. */
  ringRadius?: number;
  /** Nodig om de focus later weer op dit element te zetten, met `moveFocus`. */
  focusRef?: RefObject<View>;
}

/** De browser laat deze rollen alleen met Enter werken. Voor een knop doet React Native Web de spatiebalk zelf. */
const NEEDS_SPACEBAR = ['checkbox', 'radio', 'tab'];

/** Zegt of de focus getoond moet worden. Op web niet na een klik met de muis, net zoals de browser dat doet. */
function isVisibleFocus(target: unknown): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return true;
  return target.matches(':focus-visible');
}

/**
 * De basis van alles waar je op kan tikken: een `Pressable` met in zwart-wit een duidelijke focusrand (Story_014, BR-50).
 * Keuzes en tabs werken op web ook met de spatiebalk (AC8). In Normaal blijft de focuslijn van de browser.
 */
export function FocusPressable({ children, onPress, ringRadius, focusRef, ...props }: FocusPressableProps) {
  const isHighContrast = useIsHighContrast();
  const [isFocused, setIsFocused] = useState(false);
  const role = props.role ?? props.accessibilityRole;
  const ring = isHighContrast && isFocused && <FocusRing borderRadius={ringRadius} />;

  return (
    <Pressable
      {...props}
      ref={focusRef}
      {...(role !== undefined && NEEDS_SPACEBAR.includes(role) ? spacebarPress(onPress) : {})}
      onPress={onPress}
      onFocus={(event) => setIsFocused(isVisibleFocus(event.target))}
      onBlur={() => setIsFocused(false)}
    >
      {typeof children === 'function' ? (
        children(ring)
      ) : (
        <>
          {children}
          {ring}
        </>
      )}
    </Pressable>
  );
}

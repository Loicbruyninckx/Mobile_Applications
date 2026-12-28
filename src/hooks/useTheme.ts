import { createContext, useContext } from 'react';
import { useWindowDimensions, type ViewStyle } from 'react-native';
import { palettes, type Colors, type DisplayMode } from '../theme/colors';

interface DisplayModeValue {
  mode: DisplayMode;
  setMode: (mode: DisplayMode) => void;
}

interface Theme {
  colors: Colors;
  /** Waar in beide zwart-witte weergaven. Dan krijgt elk vlak een rand en is er niets doorzichtig (BR-49, BR-50). */
  isHighContrast: boolean;
  /** De rand rond een leeg vlak in zwart-wit, want dat valt anders weg tegen de achtergrond. In Normaal is ze er niet. */
  outline: ViewStyle;
}

/** Vanaf deze lettergrootte komt onder elkaar wat anders naast elkaar staat (Story_014, design hoofdstuk 7E). */
const LARGE_TEXT_SCALE = 1.3;

function toTheme(mode: DisplayMode): Theme {
  const colors = palettes[mode];
  const isHighContrast = mode !== 'normal';
  return { colors, isHighContrast, outline: isHighContrast ? { borderWidth: 2, borderColor: colors.border } : {} };
}

/** Eén vast object per weergave, zodat een component niet onnodig opnieuw tekent. */
const THEMES: Record<DisplayMode, Theme> = {
  normal: toTheme('normal'),
  'black-on-white': toTheme('black-on-white'),
  'white-on-black': toTheme('white-on-black'),
};

/** De gekozen weergave. Zonder `DisplayModeProvider`, zoals in Storybook en in tests, geldt Normaal. */
export const DisplayModeContext = createContext<DisplayModeValue>({ mode: 'normal', setMode: () => {} });

/** Geeft de gekozen weergave en de functie om ze te wijzigen (Story_014, AC2). */
export function useDisplayMode(): DisplayModeValue {
  return useContext(DisplayModeContext);
}

/** Geeft de kleuren van de gekozen weergave. Wijzigt de keuze, dan tekent de component opnieuw en houdt ze haar state (BR-48). */
export function useColors(): Colors {
  return THEMES[useDisplayMode().mode].colors;
}

/** Zegt of de app in een van de twee zwart-witte weergaven staat (Story_014). */
export function useIsHighContrast(): boolean {
  return THEMES[useDisplayMode().mode].isHighContrast;
}

/**
 * Maakt een hook die de stijlen van een component geeft in de gekozen weergave (Story_014, BR-53).
 * Elke weergave wordt één keer gemaakt en daarna hergebruikt. Roep dit buiten de component op, zoals `StyleSheet.create`.
 */
export function createThemedStyles<T>(create: (theme: Theme) => T): () => T {
  const created: Partial<Record<DisplayMode, T>> = {};
  return function useThemedStyles(): T {
    const { mode } = useDisplayMode();
    const styles = created[mode] ?? create(THEMES[mode]);
    created[mode] = styles;
    return styles;
  };
}

/** Zegt of de letters op het toestel groot staan, zodat een rij een kolom kan worden (Story_014, AC7). */
export function useIsLargeText(): boolean {
  return useWindowDimensions().fontScale >= LARGE_TEXT_SCALE;
}

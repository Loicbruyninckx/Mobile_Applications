/** De drie weergaven uit Instellingen (Story_014, BR-48). */
export type DisplayMode = 'normal' | 'black-on-white' | 'white-on-black';

/**
 * De kleur per rol. Er zijn twee soorten vlakken: leeg (`background`, `surface`, `surfaceRaised`) met tekst in `text`,
 * en vol (`accent`, `error`, `warning`, `success`) met tekst in `onAccent` (Story_014, design hoofdstuk 7B).
 */
export interface Colors {
  background: string;
  surface: string;
  surfaceRaised: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  accent: string;
  onAccent: string;
  error: string;
  warning: string;
  success: string;
  /** Het vlak achter een pop-up, over het scherm heen (Story_028). */
  overlay: string;
  /** De blokjes en de achtergrond van een QR-code. Gelijk in elke weergave, anders scant hij slecht (BR-52). */
  qrDark: string;
  qrLight: string;
}

const BLACK = '#000000';
const WHITE = '#FFFFFF';
const QR = { qrDark: BLACK, qrLight: WHITE };

/** Maakt een zwart-witpalet: alles wat je leest in de ene kleur, elk leeg vlak in de andere (Story_014, BR-49). */
function twoColors(ink: string, paper: string): Colors {
  return {
    background: paper,
    surface: paper,
    surfaceRaised: paper,
    text: ink,
    textSecondary: ink,
    textMuted: ink,
    border: ink,
    accent: ink,
    onAccent: paper,
    error: ink,
    warning: ink,
    success: ink,
    overlay: paper,
    ...QR,
  };
}

/** Alle kleuren van de app. Gebruik ze in schermen en componenten via `useColors` of `createThemedStyles` (Story_014, BR-53). */
export const palettes: Record<DisplayMode, Colors> = {
  normal: {
    background: '#0B0B0B',
    surface: '#1A1A1A',
    surfaceRaised: '#262626',
    text: '#F5F5F0',
    textSecondary: '#9A9A9A',
    textMuted: '#5E5E5E',
    border: '#2E2E2E',
    accent: '#DAFF3E',
    onAccent: '#0B0B0B',
    error: '#FF6B6B',
    warning: '#FFC94D',
    success: '#DAFF3E',
    overlay: 'rgba(0, 0, 0, 0.75)',
    ...QR,
  },
  'black-on-white': twoColors(BLACK, WHITE),
  'white-on-black': twoColors(WHITE, BLACK),
};

export const fonts = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodyBold: 'Inter_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
};

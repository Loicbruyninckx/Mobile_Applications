import { Text as RNText, StyleSheet } from 'react-native';
import { useScreenReaderFocus } from '../../hooks/useScreenReaderFocus';
import { createThemedStyles } from '../../hooks/useTheme';
import { fonts } from '../../theme/colors';

type TextSize = 'sm' | 'md' | 'lg' | 'heading' | 'xl' | 'xxl';
type TextWeight = 'normal' | 'medium' | 'bold';

interface TextProps {
  children: React.ReactNode;
  size?: TextSize;
  weight?: TextWeight;
  font?: 'body' | 'display';
  color?: string;
  align?: 'left' | 'center' | 'right';
  underline?: boolean;
  numberOfLines?: number;
  /** Laat de schermlezer een nieuwe melding vanzelf voorlezen (Story_003, design hoofdstuk 2). */
  announce?: boolean;
  /** Duidt een titel aan als kop, zodat een schermlezer erheen kan springen (Story_010). */
  accessibilityRole?: 'header';
  /** Zet de schermlezer op deze tekst zodra ze verschijnt, bijvoorbeeld bij een bevestiging (Story_009). */
  focusOnMount?: boolean;
  /** Hoeveel keer de tekst hoogstens groeit met de lettergrootte van het toestel. Bij 1 groeit ze niet (Story_014, AC7). */
  maxScale?: number;
  testID?: string;
}

/** Grote titels groeien beperkt mee, anders breekt een woord in het midden. Gewone tekst heeft geen grens (Story_014, design 7E). */
const MAX_SCALES: Partial<Record<TextSize, number>> = { heading: 1.8, xl: 1.6, xxl: 1.3 };

function fontFamily(font: 'body' | 'display', weight: TextWeight): string {
  if (font === 'display') return weight === 'bold' ? fonts.display : fonts.displayMedium;
  if (weight === 'bold') return fonts.bodyBold;
  if (weight === 'medium') return fonts.bodyMedium;
  return fonts.body;
}

export function Text({
  children,
  size = 'md',
  weight = 'normal',
  font,
  color,
  align = 'left',
  underline = false,
  numberOfLines,
  announce = false,
  accessibilityRole,
  focusOnMount = false,
  maxScale = MAX_SCALES[size],
  testID,
}: TextProps) {
  const styles = useStyles();
  const ref = useScreenReaderFocus(focusOnMount);
  const family = font ?? (size === 'heading' || size === 'xl' || size === 'xxl' ? 'display' : 'body');

  return (
    <RNText
      ref={ref}
      style={[
        styles.base,
        styles[size],
        { fontFamily: fontFamily(family, weight), textAlign: align },
        underline && styles.underline,
        color !== undefined && { color },
      ]}
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={maxScale}
      accessibilityRole={accessibilityRole}
      accessibilityLiveRegion={announce ? 'polite' : undefined}
      testID={testID}
    >
      {children}
    </RNText>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    base: {
      color: colors.text,
    },
    sm: { fontSize: 13, lineHeight: 18 },
    md: { fontSize: 15, lineHeight: 22 },
    lg: { fontSize: 18, lineHeight: 24 },
    heading: { fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
    xl: { fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
    xxl: { fontSize: 42, lineHeight: 46, letterSpacing: -1 },
    underline: { textDecorationLine: 'underline' },
  }),
);

import { View, StyleSheet } from 'react-native';
import { createThemedStyles } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  /** Wat de schermlezer voorleest bij een klikbare kaart, in plaats van de inhoud. Geef dit altijd mee met `onPress` (Story_011). */
  accessibilityLabel?: string;
  variant?: 'default' | 'raised' | 'accent' | 'dashed';
  highlighted?: boolean;
  testID?: string;
}

/**
 * Een vlak met ronde hoeken. Met `onPress` is de hele kaart een knop (Story_011, AC3).
 * In zwart-wit heeft elk vlak een rand, want het valt anders weg tegen de achtergrond (Story_014, BR-50).
 */
export function Card({
  children,
  onPress,
  accessibilityLabel,
  variant = 'default',
  highlighted = false,
  testID,
}: CardProps) {
  const styles = useStyles();
  const style = [styles.base, styles[variant], highlighted && styles.highlighted];

  if (onPress !== undefined) {
    return (
      <FocusPressable
        onPress={onPress}
        ringRadius={22}
        style={style}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </FocusPressable>
    );
  }

  return (
    <View style={style} testID={testID}>
      {children}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      borderRadius: 24,
      borderWidth: isHighContrast ? 2 : 1,
      borderColor: isHighContrast ? colors.border : 'transparent',
      overflow: 'hidden',
    },
    default: { backgroundColor: colors.surface },
    raised: { backgroundColor: colors.surfaceRaised },
    accent: { backgroundColor: colors.accent },
    dashed: { backgroundColor: isHighContrast ? colors.background : 'transparent', borderColor: colors.accent, borderStyle: 'dashed' },
    highlighted: { borderColor: colors.accent, ...(isHighContrast ? { borderWidth: 4 } : {}) },
  }),
);

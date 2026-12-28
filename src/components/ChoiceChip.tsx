import { StyleSheet } from 'react-native';
import { createThemedStyles, useColors, useIsHighContrast } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';

interface ChoiceChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  variant?: 'light' | 'accent';
  /** Dimt de keuze en negeert tikken, zoals tijdens het posten (Story_005, review N12). */
  disabled?: boolean;
  testID?: string;
}

/** Een keuze die je aan- of uitvinkt, zoals een groep om een rating mee te delen (Story_005, review N12). Een vinkje toont dat ze aan staat (Story_014, BR-51). */
export function ChoiceChip({ label, selected, onPress, variant = 'light', disabled = false, testID }: ChoiceChipProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  // In zwart-wit is een uitgeschakelde keuze een leeg vlak met een streepjesrand, dus met gewone tekst.
  const isFilled = selected && !(disabled && isHighContrast);
  const color = isFilled ? colors.onAccent : colors.text;

  return (
    <FocusPressable
      ringRadius={999}
      onPress={onPress}
      disabled={disabled}
      style={[styles.base, isFilled ? styles[variant] : styles.unselected, disabled && styles.disabled]}
      role="checkbox"
      aria-checked={selected}
      accessibilityLabel={label}
      testID={testID}
    >
      {selected && <Icon name="checkmark" size={18} color={color} />}
      <Text size="lg" weight="bold" font="display" color={color}>{label}</Text>
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 48,
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: isHighContrast ? 2 : 1,
    },
    light: { backgroundColor: colors.text, borderColor: colors.text },
    accent: { backgroundColor: colors.accent, borderColor: colors.accent },
    unselected: { backgroundColor: isHighContrast ? colors.background : 'transparent', borderColor: colors.border },
    disabled: isHighContrast ? { borderStyle: 'dashed' } : { opacity: 0.7 },
  }),
);

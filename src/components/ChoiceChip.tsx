import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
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

/** Een keuze die je aan- of uitvinkt, zoals een groep om een rating mee te delen (Story_005, review N12). */
export function ChoiceChip({ label, selected, onPress, variant = 'light', disabled = false, testID }: ChoiceChipProps) {
  const color = selected ? colors.onAccent : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.base, selected ? styles[variant] : styles.unselected, disabled && styles.disabled]}
      role="checkbox"
      aria-checked={selected}
      accessibilityLabel={label}
      testID={testID}
    >
      {selected && variant === 'light' && <Icon name="checkmark" size={18} color={color} />}
      <Text size="lg" weight="bold" font="display" color={color}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
  },
  light: { backgroundColor: colors.text, borderColor: colors.text },
  accent: { backgroundColor: colors.accent, borderColor: colors.accent },
  unselected: { backgroundColor: 'transparent', borderColor: colors.border },
  disabled: { opacity: 0.7 },
});

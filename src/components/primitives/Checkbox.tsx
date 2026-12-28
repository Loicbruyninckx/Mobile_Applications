import { View, StyleSheet } from 'react-native';
import { createThemedStyles, useColors } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';
import { Icon } from './Icon';
import { Text } from './Text';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  testID?: string;
}

/**
 * Een keuze die je aan- of uitvinkt. De schermlezer leest het label en de stand voor (Story_011, AC3).
 * De hele rij is het raakvlak, minstens 56 hoog. Een lang label loopt over meer regels (Story_012).
 * Op web werkt hij met Enter en met de spatiebalk.
 */
export function Checkbox({ label, checked, onChange, testID }: CheckboxProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <FocusPressable
      onPress={() => onChange(!checked)}
      ringRadius={12}
      style={styles.container}
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={label}
      testID={testID}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked && <Icon name="checkmark" size={18} color={colors.onAccent} />}
      </View>
      <View style={styles.label}>
        <Text size="md">{label}</Text>
      </View>
    </FocusPressable>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 56,
      paddingVertical: 8,
      paddingHorizontal: isHighContrast ? 14 : 0,
    },
    box: {
      width: 24,
      height: 24,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
    label: { flex: 1 },
  }),
);

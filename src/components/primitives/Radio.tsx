import { Platform, View, StyleSheet } from 'react-native';
import { createThemedStyles } from '../../hooks/useTheme';
import { FocusPressable } from './FocusPressable';
import { Text } from './Text';

interface RadioProps {
  label: string;
  value: string;
  selected: boolean;
  onSelect: (value: string) => void;
  /** Zet dit uit voor een keuze die je op web met de pijltjes bereikt en niet met Tab. Zie `RadioGroup`. */
  isTabStop?: boolean;
  testID?: string;
}

/**
 * Eén keuze uit een reeks. De schermlezer leest het label en de stand voor (Story_011, AC3).
 * De hele rij is het raakvlak, minstens 56 hoog. Een stip toont de keuze, dus niet alleen een kleur (Story_014, BR-51).
 */
export function Radio({ label, value, selected, onSelect, isTabStop = true, testID }: RadioProps) {
  const styles = useStyles();

  return (
    <FocusPressable
      onPress={() => onSelect(value)}
      ringRadius={12}
      style={styles.container}
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityLabel={label}
      testID={testID}
      {...(Platform.OS === 'web' ? { tabIndex: isTabStop ? 0 : -1 } : {})}
    >
      <View style={[styles.circle, selected && styles.circleSelected]}>
        {selected && <View style={styles.dot} />}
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
    circle: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circleSelected: { borderColor: colors.accent },
    dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent },
    label: { flex: 1 },
  }),
);

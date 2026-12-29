import { StyleSheet, View } from 'react-native';
import { useColors, useIsHighContrast } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { Spinner } from './primitives/Spinner';
import { Text } from './primitives/Text';

interface MenuRowProps {
  label: string;
  onPress: () => void;
  danger?: boolean;
  isLoading?: boolean;
  /** Dimt de rij en negeert tikken. In zwart-wit krijgt ze een streepjesrand, zoals `StyledButton` (Story_016, AC6). */
  disabled?: boolean;
  testID?: string;
}

/** Een rij in een menu, zoals op Profiel. De hele rij is een knop. */
export function MenuRow({ label, onPress, danger = false, isLoading = false, disabled = false, testID }: MenuRowProps) {
  const colors = useColors();
  const isHighContrast = useIsHighContrast();
  const color = danger ? colors.error : colors.text;

  return (
    <FocusPressable
      ringRadius={22}
      onPress={onPress}
      disabled={isLoading || disabled}
      style={[styles.base, disabled && (isHighContrast ? [styles.dashed, { borderColor: colors.border }] : styles.dimmed)]}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
    >
      <View style={styles.label}>
        <Text size="lg" weight="medium" color={color}>{label}</Text>
      </View>
      {isLoading ? <Spinner color={color} /> : <Icon name="chevron-forward" size={20} color={danger ? color : colors.textSecondary} />}
    </FocusPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  dimmed: { opacity: 0.7 },
  dashed: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 22 },
  label: { flex: 1 },
});

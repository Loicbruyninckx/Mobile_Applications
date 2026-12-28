import { StyleSheet, View } from 'react-native';
import { useColors } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { Spinner } from './primitives/Spinner';
import { Text } from './primitives/Text';

interface MenuRowProps {
  label: string;
  onPress: () => void;
  danger?: boolean;
  isLoading?: boolean;
  testID?: string;
}

export function MenuRow({ label, onPress, danger = false, isLoading = false, testID }: MenuRowProps) {
  const colors = useColors();
  const color = danger ? colors.error : colors.text;

  return (
    <FocusPressable
      ringRadius={22}
      onPress={onPress}
      disabled={isLoading}
      style={styles.base}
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
  label: { flex: 1 },
});

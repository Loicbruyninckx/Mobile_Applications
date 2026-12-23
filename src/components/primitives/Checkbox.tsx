import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from './Text';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Een keuze die je aan- of uitvinkt. De schermlezer leest het label en de stand voor (Story_011, AC3). */
export function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      style={styles.container}
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={label}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked && <Text size="sm">✓</Text>}
      </View>
      <Text size="md">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  box: {},
  boxChecked: {},
});

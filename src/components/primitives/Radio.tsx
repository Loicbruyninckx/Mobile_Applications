import { Pressable, View, StyleSheet } from 'react-native';
import { Text } from './Text';

interface RadioProps {
  label: string;
  value: string;
  selected: boolean;
  onSelect: (value: string) => void;
}

/** Eén keuze uit een reeks. De schermlezer leest het label en de stand voor (Story_011, AC3). */
export function Radio({ label, value, selected, onSelect }: RadioProps) {
  return (
    <Pressable
      onPress={() => onSelect(value)}
      style={styles.container}
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityLabel={label}
    >
      <View style={[styles.circle, selected && styles.circleSelected]}>
        {selected && <View style={styles.dot} />}
      </View>
      <Text size="md">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center' },
  circle: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  circleSelected: {},
  dot: { borderRadius: 999 },
});

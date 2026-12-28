import { StyleSheet, View } from 'react-native';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import { FocusPressable } from './primitives/FocusPressable';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testID?: string;
}

/**
 * Een rij keuzes waarvan er één actief is, zoals de sortering van Mijn ratings (Story_011).
 * De actieve keuze heeft een vinkje. Bij grote letters staan de keuzes onder elkaar (Story_014, BR-51 en AC7).
 */
export function SegmentedControl<T extends string>({ options, value, onChange, testID }: SegmentedControlProps<T>) {
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <View style={[styles.base, isLargeText && styles.column]} role="tablist" testID={testID}>
      {options.map((option) => {
        const active = option.value === value;
        const color = active ? colors.onAccent : colors.textSecondary;
        return (
          <FocusPressable
            key={option.value}
            onPress={() => onChange(option.value)}
            ringRadius={24}
            style={[styles.segment, active && styles.active]}
            role="tab"
            aria-selected={active}
            accessibilityLabel={option.label}
            testID={testID !== undefined ? `${testID}-${option.value}` : undefined}
          >
            {active && <Icon name="checkmark" size={18} color={color} />}
            <View style={styles.label}>
              <Text size="lg" weight="bold" font="display" color={color} align="center">
                {option.label}
              </Text>
            </View>
          </FocusPressable>
        );
      })}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      padding: 4,
      borderRadius: 28,
      backgroundColor: colors.surface,
      ...outline,
    },
    column: { flexDirection: 'column' },
    segment: {
      // Het actieve deel heeft een vinkje en krijgt dus iets meer plaats.
      flexGrow: 1,
      flexShrink: 1,
      flexDirection: 'row',
      gap: 4,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 8,
      paddingVertical: 8,
      borderRadius: 24,
    },
    label: { flexShrink: 1 },
    active: { backgroundColor: colors.text },
  }),
);

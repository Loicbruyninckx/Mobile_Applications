import { StyleSheet, View } from 'react-native';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import type { Score } from '../types/Rating';
import { radioKeys } from '../utils/radioKeys';
import { FocusPressable } from './primitives/FocusPressable';
import { Text } from './primitives/Text';

const SCORES: Score[] = [1, 2, 3, 4, 5];

export const SCORE_LABELS: Record<Score, string> = {
  1: 'Niet lekker',
  2: 'Matig',
  3: 'Oké',
  4: 'Heel goed',
  5: 'Top!',
};

interface StarRatingProps {
  value?: Score;
  onChange: (score: Score) => void;
  testID?: string;
}

/** Geeft een score van 1 tot 5. Elk vak toont zijn cijfer, en het scherm toont de score ook in woorden (Story_014, BR-51). */
export function StarRating({ value, onChange, testID }: StarRatingProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.row} role="radiogroup" aria-label="Score" {...radioKeys(SCORES, value, onChange)}>
      {SCORES.map((score) => {
        const filled = value !== undefined && score <= value;
        const chosen = score === value;
        return (
          <FocusPressable
            ringRadius={16}
            key={score}
            onPress={() => onChange(score)}
            style={[styles.button, filled ? styles.filled : styles.empty, chosen && styles.chosen]}
            role="radio"
            aria-checked={chosen}
            aria-label={score === 1 ? '1 ster' : `${score} sterren`}
            testID={testID !== undefined ? `${testID}-${score}` : undefined}
          >
            <View testID={filled && testID !== undefined ? `${testID}-${score}-filled` : undefined}>
              <Text size="lg" weight="bold" font="display" color={filled ? colors.onAccent : colors.textSecondary}>
                {score}
              </Text>
            </View>
          </FocusPressable>
        );
      })}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: 8 },
    button: {
      flex: 1,
      minHeight: 60,
      paddingVertical: 8,
      borderRadius: 18,
      borderWidth: isHighContrast ? 2 : 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filled: { backgroundColor: colors.accent, borderColor: colors.accent },
    empty: { backgroundColor: colors.surface, borderColor: colors.border },
    chosen: { borderWidth: 3, borderColor: colors.text },
  }),
);

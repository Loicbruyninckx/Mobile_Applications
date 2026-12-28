import { View, StyleSheet } from 'react-native';
import { createThemedStyles } from '../../hooks/useTheme';

interface FocusRingProps {
  /** De ronding van het element waar de rand in ligt. */
  borderRadius?: number;
}

/**
 * De focusrand voor de zwart-witte weergaven: 3 in de tekstkleur, 2 in de achtergrond en weer 3 in de tekstkleur (Story_014, BR-50).
 * Door die dubbele lijn is de focus zichtbaar op een leeg en op een vol vlak. Ligt binnen de rand van het element.
 */
export function FocusRing({ borderRadius = 0 }: FocusRingProps) {
  const styles = useStyles();
  const inner = (distance: number) => ({ borderRadius: Math.max(0, borderRadius - distance) });

  return (
    <View style={[styles.line, styles.outer, { borderRadius }]} testID="focus-ring">
      <View style={[styles.line, styles.middle, inner(3)]}>
        <View style={[styles.line, styles.outer, inner(5)]} />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    line: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' },
    outer: { borderWidth: 3, borderColor: colors.text },
    middle: { borderWidth: 2, borderColor: colors.background },
  }),
);

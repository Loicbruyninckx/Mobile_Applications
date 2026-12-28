import { StyleSheet, View } from 'react-native';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';
import { StarDisplay } from './StarDisplay';

export function LoginHero() {
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <View style={styles.card} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {/* Bij grote letters neemt het label de plaats van het glas in (review N55). */}
      {!isLargeText && <Icon name="beer-outline" size={64} color={colors.textMuted} />}
      <View style={styles.score}>
        <StarDisplay score={4.5} />
      </View>
      <View style={styles.cafe}>
        <Text weight="bold">@ Je stamcafé</Text>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    card: {
      minHeight: 220,
      borderRadius: 28,
      backgroundColor: colors.surface,
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    score: { position: 'absolute', top: 18, right: 18, transform: [{ rotate: '4deg' }] },
    cafe: {
      position: 'absolute',
      left: 18,
      bottom: 18,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.background,
      ...outline,
    },
  }),
);

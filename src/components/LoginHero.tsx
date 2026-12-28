import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';
import { StarDisplay } from './StarDisplay';

export function LoginHero() {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <View style={[styles.card, isLargeText && styles.cardLarge]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {/* Bij grote letters valt het glas weg (review N55) en staan score en label onder elkaar (review N60). */}
      {!isLargeText && <Icon name="beer-outline" size={64} color={colors.textMuted} />}
      <View style={isLargeText ? styles.scoreLarge : styles.score}>
        <StarDisplay score={4.5} />
      </View>
      <View style={[styles.cafe, isLargeText ? styles.cafeLarge : styles.cafeCorner]}>
        <Text weight="bold">{t('login.heroCafe')}</Text>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    card: {
      // Laag genoeg om de knop "Inloggen" in beeld te houden, ook met de taalknop erboven (Story_015).
      minHeight: 196,
      borderRadius: 28,
      backgroundColor: colors.surface,
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardLarge: { gap: 12, padding: 18 },
    score: { position: 'absolute', top: 18, right: 18, transform: [{ rotate: '4deg' }] },
    scoreLarge: { alignSelf: 'flex-end' },
    cafeCorner: { position: 'absolute', left: 18, bottom: 18, borderRadius: 999 },
    // Het label kan dan over twee regels lopen. Met een kleinere ronding blijft de tekst binnen het vlak.
    cafeLarge: { alignSelf: 'flex-start', borderRadius: 24 },
    cafe: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: colors.background,
      ...outline,
    },
  }),
);

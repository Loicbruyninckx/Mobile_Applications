import { View, StyleSheet } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors } from '../hooks/useTheme';
import { Icon } from './primitives/Icon';
import { Text } from './primitives/Text';
import { formatScore } from '../utils/formatScore';

interface StarDisplayProps {
  score: number;
  variant?: 'pill' | 'plain';
  size?: 'md' | 'lg';
  testID?: string;
}

/** Toont een score als ster met een cijfer, dus nooit alleen met kleur (Story_014, BR-51). */
export function StarDisplay({ score, variant = 'pill', size = 'md', testID }: StarDisplayProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const color = variant === 'pill' ? colors.onAccent : colors.accent;
  const text = formatScore(score);

  return (
    <View
      style={[styles.base, variant === 'pill' && styles.pill, variant === 'pill' && size === 'lg' && styles.pillLarge]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('score.outOfFive', { score: text })}
      testID={testID}
    >
      <Icon name="star" size={size === 'lg' ? 22 : 18} color={color} />
      <Text size={size === 'lg' ? 'xl' : 'lg'} weight="bold" font="display" color={color}>
        {text}
      </Text>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    base: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4 },
    pill: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 8,
      // Zo valt de score ook op een foto met dezelfde kleur op (Story_014, design 7C).
      ...(isHighContrast ? { borderWidth: 2, borderColor: colors.onAccent } : {}),
    },
    pillLarge: { paddingHorizontal: 18, paddingVertical: 10 },
  }),
);

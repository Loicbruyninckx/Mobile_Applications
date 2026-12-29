import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { countKey } from '../i18n';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import type { WeekStats as WeekStatsData } from '../types/Home';
import { Card } from './primitives/Card';
import { FocusPressable } from './primitives/FocusPressable';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface WeekStatsProps {
  stats: WeekStatsData;
  onTopPress: () => void;
  testID?: string;
}

function Stat({ value, label, testID }: { value: number; label: string; testID?: string }) {
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <View style={!isLargeText && styles.stat}>
      <Text size="xxl" weight="bold" font="display" color={colors.onAccent} testID={testID}>{value}</Text>
      <Text size="sm" weight="medium" color={colors.onAccent}>{label}</Text>
    </View>
  );
}

/** De cijfers van je week, met een link naar je eigen ratings (Story_011, AC3). Bij grote letters staan ze onder elkaar (Story_014, AC7). */
export function WeekStats({ stats, onTopPress, testID }: WeekStatsProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <Card variant="accent" testID={testID}>
      <Stack padding="lg" gap="sm">
        <Row justify="space-between" wrap>
          <Text size="lg" weight="bold" font="display" color={colors.onAccent} accessibilityRole="header">{t('home.yourWeek')}</Text>
          <FocusPressable
            onPress={onTopPress}
            ringRadius={12}
            style={styles.link}
            accessibilityRole="link"
            accessibilityLabel={t('home.myTop')}
            testID="home-week-top"
          >
            <Text weight="bold" color={colors.onAccent} underline>{t('home.myTop')} ›</Text>
          </FocusPressable>
        </Row>
        <View style={isLargeText ? styles.statsLarge : styles.stats}>
          <Stat value={stats.ratingCount} label={t(countKey('weekBeers', stats.ratingCount))} testID="home-week-ratings" />
          <Stat value={stats.newStyleCount} label={t(countKey('weekStyles', stats.newStyleCount))} testID="home-week-styles" />
          <Stat value={stats.cafeCount} label={t(countKey('weekCafes', stats.cafeCount))} testID="home-week-cafes" />
        </View>
      </Stack>
    </Card>
  );
}

const useStyles = createThemedStyles(({ isHighContrast }) =>
  StyleSheet.create({
    // De extra ruimte in zwart-wit is voor de focusrand, die binnen het element ligt.
    link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: isHighContrast ? 12 : 0 },
    // Bovenaan gelijk: zo staan de cijfers naast elkaar, ook als een label over twee regels loopt (Story_015).
    stats: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    statsLarge: { gap: 8 },
    stat: { flex: 1 },
  }),
);

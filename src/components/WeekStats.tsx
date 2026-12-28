import { StyleSheet, View } from 'react-native';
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
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();

  return (
    <Card variant="accent" testID={testID}>
      <Stack padding="lg" gap="sm">
        <Row justify="space-between" wrap>
          <Text size="lg" weight="bold" font="display" color={colors.onAccent}>Jouw week</Text>
          <FocusPressable
            onPress={onTopPress}
            ringRadius={12}
            style={styles.link}
            accessibilityRole="link"
            accessibilityLabel="Mijn top"
            testID="home-week-top"
          >
            <Text weight="bold" color={colors.onAccent} underline>Mijn top ›</Text>
          </FocusPressable>
        </Row>
        <View style={isLargeText ? styles.statsLarge : styles.stats}>
          <Stat value={stats.ratingCount} label={stats.ratingCount === 1 ? 'bier' : 'bieren'} testID="home-week-ratings" />
          <Stat value={stats.newStyleCount} label={stats.newStyleCount === 1 ? 'nieuwe stijl' : 'nieuwe stijlen'} testID="home-week-styles" />
          <Stat value={stats.cafeCount} label={stats.cafeCount === 1 ? 'café' : 'cafés'} testID="home-week-cafes" />
        </View>
      </Stack>
    </Card>
  );
}

const useStyles = createThemedStyles(({ isHighContrast }) =>
  StyleSheet.create({
    // De extra ruimte in zwart-wit is voor de focusrand, die binnen het element ligt.
    link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: isHighContrast ? 12 : 0 },
    stats: { flexDirection: 'row', alignItems: 'flex-end' },
    statsLarge: { gap: 8 },
    stat: { flex: 1 },
  }),
);

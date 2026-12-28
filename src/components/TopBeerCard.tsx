import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { createThemedStyles, useColors, useIsHighContrast } from '../hooks/useTheme';
import type { TopBeer } from '../types/Home';
import { formatScore } from '../utils/formatScore';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { PhotoBox } from './PhotoBox';
import { StarDisplay } from './StarDisplay';

interface TopBeerCardProps {
  top: TopBeer;
  /** `TopBeerRow` kiest de breedte, zodat te zien is dat er meer volgt (Story_020). */
  width: number;
  /** Toont wie dit bier ratete (Story_024, AC1). */
  onPress: () => void;
  testID?: string;
}

/** Een topper van de week. Een tik toont wie het bier ratete (Story_024, AC1). */
export function TopBeerCard({ top, width, onPress, testID }: TopBeerCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const details = [top.beer.style, t('home.timesRated', { number: top.ratingCount })].filter((part) => part !== undefined);
  const openLabel = t('home.topOpen', { beer: top.beer.name, score: formatScore(top.averageScore) });

  return (
    <View style={{ width }}>
      <Card
        onPress={onPress}
        // Het label vervangt voor de schermlezer alle tekst op de kaart, dus ook de stijl en het aantal (review N73).
        accessibilityLabel={[openLabel, ...details].join(', ')}
        testID={testID}
      >
        <Stack padding="sm" gap="sm">
          <PhotoBox uri={top.imageUri}>
            <Stack flex={1} justify="space-between">
              <View style={styles.rank}>
                <Text size="xl" weight="bold" color={isHighContrast ? colors.onAccent : colors.accent}>#{top.rank}</Text>
              </View>
              <Row justify="flex-end">
                <StarDisplay score={top.averageScore} testID={testID !== undefined ? `${testID}-score` : undefined} />
              </Row>
            </Stack>
          </PhotoBox>
          <Stack padding="sm" gap="none">
            <Text weight="bold" font="display" testID={testID !== undefined ? `${testID}-name` : undefined}>
              {top.beer.name}
            </Text>
            <Text size="sm" color={colors.textSecondary}>{details.join(' · ')}</Text>
          </Stack>
        </Stack>
      </Card>
    </View>
  );
}

const useStyles = createThemedStyles(({ colors, isHighContrast }) =>
  StyleSheet.create({
    // In zwart-wit valt een los cijfer weg op een foto. Daarom staat het op een vol vlak, net als de score.
    rank: {
      alignSelf: 'flex-start',
      ...(isHighContrast
        ? { paddingHorizontal: 12, borderRadius: 18, borderWidth: 2, borderColor: colors.onAccent, backgroundColor: colors.accent }
        : {}),
    },
  }),
);

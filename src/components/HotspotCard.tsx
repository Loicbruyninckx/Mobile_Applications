import { useLanguage } from '../hooks/useLanguage';
import { countKey } from '../i18n';
import { useColors, useIsLargeText } from '../hooks/useTheme';
import type { Hotspot } from '../types/Home';
import { formatScore } from '../utils/formatScore';
import { Card } from './primitives/Card';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { PhotoBox } from './PhotoBox';

interface HotspotCardProps {
  hotspot: Hotspot;
  onPress: () => void;
  testID?: string;
}

/** Het populairste café van de week. Een tik opent info over het café (Story_021, AC1). */
export function HotspotCard({ hotspot, onPress, testID }: HotspotCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  const values = {
    cafe: hotspot.cafe.name,
    score: formatScore(hotspot.averageScore),
    number: hotspot.groupRatingCount,
    group: hotspot.groupName,
  };
  const accessibilityLabel = t(countKey('hotspotLabel', hotspot.groupRatingCount), values);

  return (
    <Card onPress={onPress} accessibilityLabel={accessibilityLabel} testID={testID}>
      <Stack padding="md">
        <Row gap="md">
          {/* Bij grote letters gaat de plaats naar de tekst: het vak is alleen versiering (Story_014, AC7). */}
          {!isLargeText && <PhotoBox size={72} placeholderIcon="location-outline" />}
          <Stack flex={1} gap="none">
            <Text size="sm" weight="bold" color={colors.accent}>{t('home.hotspot')}</Text>
            <Text size="lg" weight="bold" font="display" testID={testID !== undefined ? `${testID}-name` : undefined}>
              {hotspot.cafe.name}
            </Text>
            <Text size="sm" color={colors.textSecondary}>
              {t(countKey('hotspot', hotspot.groupRatingCount), values)}
            </Text>
          </Stack>
          <Icon name="chevron-forward" size={20} color={colors.textSecondary} />
        </Row>
      </Stack>
    </Card>
  );
}

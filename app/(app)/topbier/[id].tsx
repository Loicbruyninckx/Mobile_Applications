import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { countKey } from '../../../src/i18n';
import { useDetail } from '../../../src/hooks/useDetail';
import { useGoBack } from '../../../src/hooks/useGoBack';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { useColors } from '../../../src/hooks/useTheme';
import { openInMap } from '../../../src/services/locationService';
import { getTopBeerDetail } from '../../../src/services/topBeerService';
import { Card } from '../../../src/components/primitives/Card';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { Row } from '../../../src/components/primitives/Row';
import { Screen } from '../../../src/components/primitives/Screen';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { DetailStatus } from '../../../src/components/DetailStatus';
import { HomeSection } from '../../../src/components/HomeSection';
import { RatingList } from '../../../src/components/RatingList';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { StarDisplay } from '../../../src/components/StarDisplay';
import type { TopBeerDetail } from '../../../src/types/Home';
import { openRating } from '../../../src/utils/openRating';
import { topBeerPeriodStart } from '../../../src/utils/topBeerPeriod';

/** Een ander bier, of een nieuwere berekening op Home, begint met een leeg scherm. Zo klopt de lijst altijd met de kaart (Story_024, AC2). */
export default function TopBeerScreen() {
  const { id, since } = useLocalSearchParams<{ id: string; since?: string }>();
  return <TopBeerPage key={`${id} ${since}`} id={id} since={since} />;
}

/** Een topper van de week met wie hem ratete, en welke score die gaf (Story_024, AC1). */
function TopBeerPage({ id, since }: { id: string; since?: string }) {
  const { t } = useLanguage();
  const goBack = useGoBack();
  const loadDetail = useCallback(() => getTopBeerDetail(id, topBeerPeriodStart(since, new Date())), [id, since]);
  const { detail, isMissing, error, retry } = useDetail(loadDetail, 'errors.topBeerLoad');

  return (
    <Screen padding="lg" showScrollTop testID="topbeer-screen">
      <Stack gap="lg">
        <ScreenHeader title={t('topBeer.header')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="topbeer-back" />
        {detail !== undefined ? (
          <TopBeerInfo detail={detail} />
        ) : (
          <DetailStatus
            isMissing={isMissing}
            missingTitle={t('topBeer.notFound')}
            missingText={t('topBeer.notFoundText')}
            error={error}
            onRetry={retry}
            testID="topbeer"
          />
        )}
      </Stack>
    </Screen>
  );
}

/** Het bier en alle ratings van deze week. Het is maar één week, dus zonder "Meer laden". */
function TopBeerInfo({ detail: { beer, groups, averageScore, ratings } }: { detail: TopBeerDetail }) {
  const { t } = useLanguage();
  const colors = useColors();

  return (
    <>
      <Card variant="raised">
        <Stack padding="lg" gap="md">
          <Stack>
            <Text size="xl" weight="bold" accessibilityRole="header" testID="topbeer-name">{beer.name}</Text>
            {beer.style !== undefined && <Text color={colors.textSecondary} testID="topbeer-style">{beer.style}</Text>}
          </Stack>
          {averageScore !== undefined && (
            <Row gap="md" wrap>
              <StarDisplay score={averageScore} testID="topbeer-score" />
              <Text color={colors.textSecondary} testID="topbeer-count">{t(countKey('ratings', ratings.length), { number: ratings.length })}</Text>
            </Row>
          )}
          <Text size="sm" color={colors.textSecondary}>{t('topBeer.period')}</Text>
        </Stack>
      </Card>
      <HomeSection title={t('topBeer.who')} testID="topbeer-feed">
        {ratings.length === 0 ? (
          <EmptyState title={t('ratings.noneTitle')} description={t('topBeer.noneText')} />
        ) : (
          <RatingList ratings={ratings} groups={groups} onOpenRating={openRating} onOpenMap={openInMap} />
        )}
      </HomeSection>
    </>
  );
}

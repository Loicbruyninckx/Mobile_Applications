import { useCallback, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { countKey, type Message } from '../../../src/i18n';
import { toMessage } from '../../../src/i18n/AppError';
import { useGoBack } from '../../../src/hooks/useGoBack';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { useLoadOnFocus } from '../../../src/hooks/useLoadOnFocus';
import { useRatingFeed } from '../../../src/hooks/useRatingFeed';
import { useColors } from '../../../src/hooks/useTheme';
import { getCafeDetail } from '../../../src/services/cafeService';
import { openInMap } from '../../../src/services/locationService';
import { FEED_PAGE_SIZE, getGroupFeed } from '../../../src/services/feedService';
import { Card } from '../../../src/components/primitives/Card';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { Row } from '../../../src/components/primitives/Row';
import { Screen } from '../../../src/components/primitives/Screen';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { CardSkeleton } from '../../../src/components/CardSkeleton';
import { HomeSection } from '../../../src/components/HomeSection';
import { RatingFeed } from '../../../src/components/RatingFeed';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { StarDisplay } from '../../../src/components/StarDisplay';
import { StyledButton } from '../../../src/components/StyledButton';
import type { CafeDetail } from '../../../src/types/Cafe';
import type { FeedCursor } from '../../../src/types/Feed';

/** Een ander café begint met een leeg scherm, bovenaan. Een laat antwoord van het vorige telt niet. */
export default function CafeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CafeInfo key={id} id={id} />;
}

/** Een café met de ratings uit je groepen, en hun gemiddelde en aantal (Story_021). */
function CafeInfo({ id }: { id: string }) {
  const { t } = useLanguage();
  const colors = useColors();
  const goBack = useGoBack();
  const [detail, setDetail] = useState<CafeDetail | undefined>();
  const [isMissing, setIsMissing] = useState(false);
  const [error, setError] = useState<Message | undefined>();
  const requestId = useRef(0);
  const feed = useRatingFeed();
  const { show, getCount, loadMore } = feed;

  /** Laadt het café opnieuw, met zoveel ratings als er al stonden. Mislukt het, dan blijft staan wat er stond. */
  const load = useCallback(() => {
    const request = ++requestId.current;
    setError(undefined);
    getCafeDetail(id, Math.max(FEED_PAGE_SIZE, getCount()))
      .then((loaded) => {
        if (request !== requestId.current) return;
        setIsMissing(loaded === undefined);
        setDetail(loaded);
        if (loaded !== undefined) show(loaded.feed, loaded.groups.map((group) => group.id));
      })
      .catch((e: unknown) => {
        if (request === requestId.current) setError(toMessage(e, 'errors.cafeLoad'));
      });
  }, [id, getCount, show]);

  useLoadOnFocus(load);

  const renderDetail = ({ cafe, groups, averageScore, ratingCount }: CafeDetail) => {
    const loadPage = (after: FeedCursor) => getGroupFeed({ groupIds: groups.map((group) => group.id), cafeId: id }, { after });
    return (
      <>
        <Card variant="raised">
          <Stack padding="lg" gap="md">
            <Stack>
              <Text size="xl" weight="bold" accessibilityRole="header" testID="cafe-name">{cafe.name}</Text>
              <Text color={colors.textSecondary} testID="cafe-city">{cafe.city}</Text>
            </Stack>
            {averageScore !== undefined && (
              <Row gap="md" wrap>
                <StarDisplay score={averageScore} testID="cafe-score" />
                <Text color={colors.textSecondary} testID="cafe-count">{t(countKey('ratings', ratingCount), { number: ratingCount })}</Text>
              </Row>
            )}
          </Stack>
        </Card>
        <HomeSection title={t('cafe.ratings')} testID="cafe-feed">
          <RatingFeed
            feed={feed}
            groups={groups}
            empty={<EmptyState title={t('ratings.noneTitle')} description={t('cafe.noneText')} />}
            onRetry={load}
            onLoadMore={() => loadMore(loadPage)}
            onOpenMap={openInMap}
          />
        </HomeSection>
      </>
    );
  };

  const renderContent = () => {
    if (detail !== undefined) return renderDetail(detail);
    if (isMissing) {
      return (
        <Stack testID="cafe-missing">
          <EmptyState
            title={t('cafe.notFound')}
            description={t('cafe.notFoundText')}
            action={<StyledButton label={t('common.toHome')} onPress={() => router.navigate('/')} testID="cafe-home" />}
          />
        </Stack>
      );
    }
    if (error !== undefined) {
      return (
        <EmptyState
          title={t('common.somethingWrong')}
          description={t(error)}
          action={<StyledButton label={t('common.retry')} onPress={load} testID="cafe-retry" />}
        />
      );
    }
    return (
      <Stack gap="md" testID="cafe-skeleton">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </Stack>
    );
  };

  return (
    <Screen padding="lg" testID="cafe-screen">
      <Stack gap="lg">
        <ScreenHeader title={t('cafe.header')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="cafe-back" />
        {renderContent()}
      </Stack>
    </Screen>
  );
}

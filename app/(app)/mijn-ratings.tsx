import { useCallback, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { countKey, type Message } from '../../src/i18n';
import { toMessage } from '../../src/i18n/AppError';
import { useLanguage } from '../../src/hooks/useLanguage';
import { openInMap } from '../../src/services/locationService';
import { getMyRatings } from '../../src/services/ratingService';
import { useLoadOnFocus } from '../../src/hooks/useLoadOnFocus';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { Row } from '../../src/components/primitives/Row';
import { Tag } from '../../src/components/primitives/Tag';
import { EmptyState } from '../../src/components/primitives/EmptyState';
import { InputField } from '../../src/components/primitives/InputField';
import { StyledButton } from '../../src/components/StyledButton';
import { RatingCard } from '../../src/components/RatingCard';
import { CardSkeleton } from '../../src/components/CardSkeleton';
import { SegmentedControl, type SegmentOption } from '../../src/components/SegmentedControl';
import type { MyRating, RatingWithDetails } from '../../src/types/Rating';
import { openRating } from '../../src/utils/openRating';

type SortOrder = 'score' | 'recent';

const SKELETON_COUNT = 4;
/** Hoeveel ratings erbij komen per tik op "Meer laden" (Story_022, AC6). */
const PAGE_SIZE = 20;

function byScore(a: RatingWithDetails, b: RatingWithDetails): number {
  return b.score - a.score || b.createdAt.localeCompare(a.createdAt);
}

function byDate(a: RatingWithDetails, b: RatingWithDetails): number {
  return b.createdAt.localeCompare(a.createdAt);
}

function matches(rating: RatingWithDetails, term: string): boolean {
  const haystack = [
    rating.beer.name,
    rating.beer.brewery,
    rating.beer.style,
    rating.cafe?.name,
    rating.cafe?.city,
    rating.review,
  ]
    .filter((part) => part !== undefined)
    .join(' ')
    .toLowerCase();
  return haystack.includes(term.toLowerCase());
}

/** Al je eigen ratings. Zoeken, sorteren en het aantal gaan over alles, maar er staan er 20 tegelijk (Story_022, AC6). */
export default function MijnRatingsScreen() {
  const { t } = useLanguage();
  const myName = useAuthStore((state) => state.user?.username);
  const [ratings, setRatings] = useState<MyRating[] | undefined>();
  const [error, setError] = useState<Message | undefined>();
  const [sortOrder, setSortOrder] = useState<SortOrder>('score');
  const [query, setQuery] = useState('');
  const [shownCount, setShownCount] = useState(PAGE_SIZE);

  const sortOptions: SegmentOption<SortOrder>[] = [
    { value: 'score', label: t('ratings.sortScore') },
    { value: 'recent', label: t('ratings.sortRecent') },
  ];

  const load = useCallback(() => {
    setError(undefined);
    getMyRatings()
      .then(setRatings)
      .catch((e: unknown) => setError(toMessage(e, 'errors.loadFailed')));
  }, []);

  useLoadOnFocus(load);

  /** Een andere volgorde of zoekterm geeft een andere lijst, en die begint weer bij de eerste 20. */
  const changeSortOrder = (next: SortOrder) => {
    setSortOrder(next);
    setShownCount(PAGE_SIZE);
  };
  const changeQuery = (next: string) => {
    setQuery(next);
    setShownCount(PAGE_SIZE);
  };

  const visibleRatings = useMemo(() => {
    if (ratings === undefined) return [];
    const term = query.trim();
    const filtered = term === '' ? ratings : ratings.filter((rating) => matches(rating, term));
    return [...filtered].sort(sortOrder === 'score' ? byScore : byDate);
  }, [ratings, query, sortOrder]);

  const renderContent = () => {
    if (error !== undefined && ratings === undefined) {
      return (
        <EmptyState
          title={t('common.somethingWrong')}
          description={t(error)}
          action={<StyledButton label={t('common.retry')} onPress={load} testID="ratings-retry" />}
        />
      );
    }

    if (ratings === undefined) {
      return (
        <Stack gap="md">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </Stack>
      );
    }

    if (ratings.length === 0) {
      return (
        <EmptyState
          title={t('ratings.noneTitle')}
          description={t('ratings.noneText')}
          action={
            <StyledButton label={t('ratings.rateFirst')} onPress={() => router.navigate('/toevoegen')} testID="ratings-empty-add" />
          }
        />
      );
    }

    if (visibleRatings.length === 0) {
      return <EmptyState title={t('ratings.noResultTitle')} description={t('ratings.noResultText', { query: query.trim() })} />;
    }

    const byScoreOrder = sortOrder === 'score';
    return (
      <Stack gap="md">
        <Stack>
          {visibleRatings.slice(0, shownCount).map((rating, index) => (
            <RatingCard
              key={rating.id}
              rating={rating}
              rank={byScoreOrder ? index + 1 : undefined}
              variant={byScoreOrder && index === 0 ? 'hero' : 'row'}
              showDate={!byScoreOrder}
              authorName={myName}
              onOpen={() => openRating(rating.id)}
              onOpenMap={openInMap}
              testID="rating-card"
            />
          ))}
        </Stack>
        {visibleRatings.length > shownCount && (
          <StyledButton
            label={t('common.loadMore')}
            variant="secondary"
            onPress={() => setShownCount(shownCount + PAGE_SIZE)}
            testID="ratings-more"
          />
        )}
      </Stack>
    );
  };

  return (
    <Screen padding="lg" showScrollTop>
      <Stack gap="lg">
        <Row justify="space-between" gap="md" wrap>
          <Text size="xl" weight="bold" accessibilityRole="header">{t('ratings.title')}</Text>
          {ratings !== undefined && ratings.length > 0 && (
            <Tag label={t(countKey('beers', ratings.length), { number: ratings.length })} />
          )}
        </Row>
        {ratings !== undefined && ratings.length > 0 && (
          <Stack gap="md">
            <SegmentedControl options={sortOptions} value={sortOrder} onChange={changeSortOrder} testID="ratings-sort" />
            <InputField
              label={t('ratings.search')}
              showLabel={false}
              variant="pill"
              icon="search"
              value={query}
              onChangeText={changeQuery}
              placeholder={t('ratings.searchHint')}
              testID="ratings-search"
            />
          </Stack>
        )}
        {renderContent()}
      </Stack>
    </Screen>
  );
}

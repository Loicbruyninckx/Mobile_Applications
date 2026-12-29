import { useLanguage } from '../hooks/useLanguage';
import type { RatingFeedState } from '../hooks/useRatingFeed';
import type { Group } from '../types/Group';
import type { RatingLocation } from '../types/Location';
import type { OpenRatingOptions } from '../utils/openRating';
import { ErrorText } from './primitives/ErrorText';
import { Stack } from './primitives/Stack';
import { CardSkeleton } from './CardSkeleton';
import { RatingList } from './RatingList';
import { StyledButton } from './StyledButton';

interface RatingFeedProps {
  feed: RatingFeedState;
  /** De groepen waar de feed uit komt. Bij meer dan één staat de naam op de kaart. */
  groups?: Group[];
  /** Wat er staat als er geen ratings zijn. */
  empty: React.ReactNode;
  onRetry: () => void;
  onLoadMore: () => void;
  onOpenRating: (id: string, options?: OpenRatingOptions) => void;
  onOpenMap: (location: RatingLocation) => Promise<void>;
}

/** Een lijst ratings met "Meer laden", een lege staat en een fout (Story_022, AC3 en AC4). */
export function RatingFeed({ feed, groups, empty, onRetry, onLoadMore, onOpenRating, onOpenMap }: RatingFeedProps) {
  const { t } = useLanguage();
  const { page, error, isLoadingMore, moreError } = feed;

  if (page === undefined && error !== undefined) {
    return (
      <Stack gap="md">
        <ErrorText testID="feed-error">{t(error)}</ErrorText>
        <StyledButton label={t('common.retry')} variant="secondary" onPress={onRetry} testID="feed-retry" />
      </Stack>
    );
  }

  if (page === undefined) {
    return (
      <Stack gap="md" testID="feed-skeleton">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </Stack>
    );
  }

  if (page.ratings.length === 0) return <>{empty}</>;

  return (
    <Stack gap="md">
      <RatingList ratings={page.ratings} groups={groups} onOpenRating={onOpenRating} onOpenMap={onOpenMap} />
      {moreError !== undefined && <ErrorText testID="feed-more-error">{t(moreError)}</ErrorText>}
      {page.nextCursor !== undefined && (
        <StyledButton label={t('common.loadMore')} variant="secondary" isLoading={isLoadingMore} onPress={onLoadMore} testID="feed-more" />
      )}
    </Stack>
  );
}

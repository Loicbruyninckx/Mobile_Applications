import { useLanguage } from '../hooks/useLanguage';
import type { RatingFeedState } from '../hooks/useRatingFeed';
import { useAuthStore } from '../state/useAuthStore';
import type { HomeFeedRating } from '../types/Feed';
import type { Group } from '../types/Group';
import type { RatingLocation } from '../types/Location';
import { ErrorText } from './primitives/ErrorText';
import { Stack } from './primitives/Stack';
import { CardSkeleton } from './CardSkeleton';
import { FeedCard } from './FeedCard';
import { StyledButton } from './StyledButton';

interface RatingFeedProps {
  feed: RatingFeedState;
  /** De groepen waar de feed uit komt. Bij meer dan één staat de naam op de kaart. */
  groups?: Group[];
  /** Wat er staat als er geen ratings zijn. */
  empty: React.ReactNode;
  onRetry: () => void;
  onLoadMore: () => void;
  onOpenRating: (id: string) => void;
  onOpenMap: (location: RatingLocation) => Promise<void>;
}

/** De groepen waarmee een rating gedeeld is, als dat iets toevoegt. */
function groupLabel(rating: HomeFeedRating, groups: Group[]): string | undefined {
  if (groups.length < 2) return undefined;
  return groups.filter((group) => rating.groupIds.includes(group.id)).map((group) => group.name).join(', ');
}

/**
 * Een lijst ratings met "Meer laden", een lege staat en een fout (Story_022, AC3 en AC4).
 * De eigen foto komt altijd uit de store, zodat een net gewijzigde foto overal meteen klopt (Story_016, AC1 en AC3).
 */
export function RatingFeed({ feed, groups = [], empty, onRetry, onLoadMore, onOpenRating, onOpenMap }: RatingFeedProps) {
  const { t } = useLanguage();
  const myUserId = useAuthStore((state) => state.user?.id);
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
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
      {page.ratings.map((rating) => (
        <FeedCard
          key={rating.id}
          rating={rating}
          imageUri={rating.imageUri}
          avatarUri={rating.userId === myUserId ? myAvatarUri : rating.authorAvatarUri}
          groupLabel={groupLabel(rating, groups)}
          isMine={rating.userId === myUserId}
          onOpen={() => onOpenRating(rating.id)}
          onOpenMap={onOpenMap}
          testID="feed-card"
        />
      ))}
      {moreError !== undefined && <ErrorText testID="feed-more-error">{t(moreError)}</ErrorText>}
      {page.nextCursor !== undefined && (
        <StyledButton label={t('common.loadMore')} variant="secondary" isLoading={isLoadingMore} onPress={onLoadMore} testID="feed-more" />
      )}
    </Stack>
  );
}

import { useLoadLikes } from '../hooks/useLoadLikes';
import { useAuthStore } from '../state/useAuthStore';
import type { HomeFeedRating } from '../types/Feed';
import type { Group } from '../types/Group';
import type { RatingLocation } from '../types/Location';
import type { OpenRatingOptions } from '../utils/openRating';
import { Stack } from './primitives/Stack';
import { FeedCard } from './FeedCard';

interface RatingListProps {
  ratings: HomeFeedRating[];
  /** De groepen waar de ratings uit komen. Bij meer dan één staat de naam op de kaart. */
  groups?: Group[];
  onOpenRating: (id: string, options?: OpenRatingOptions) => void;
  onOpenMap: (location: RatingLocation) => Promise<void>;
}

/** De groepen waarmee een rating gedeeld is, als dat iets toevoegt. */
function groupLabel(rating: HomeFeedRating, groups: Group[]): string | undefined {
  if (groups.length < 2) return undefined;
  return groups.filter((group) => rating.groupIds.includes(group.id)).map((group) => group.name).join(', ');
}

/**
 * De kaarten van een lijst ratings (Story_022 en Story_024), met hun likes (Story_025).
 * De eigen foto komt altijd uit de store, zodat een net gewijzigde foto overal meteen klopt (Story_016, AC1 en AC3).
 */
export function RatingList({ ratings, groups = [], onOpenRating, onOpenMap }: RatingListProps) {
  const myUserId = useAuthStore((state) => state.user?.id);
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
  useLoadLikes(ratings);

  return (
    <Stack gap="md">
      {ratings.map((rating) => (
        <FeedCard
          key={rating.id}
          rating={rating}
          imageUri={rating.imageUri}
          avatarUri={rating.userId === myUserId ? myAvatarUri : rating.authorAvatarUri}
          groupLabel={groupLabel(rating, groups)}
          isMine={rating.userId === myUserId}
          onOpen={() => onOpenRating(rating.id)}
          onShowLikers={() => onOpenRating(rating.id, { showLikers: true })}
          onOpenMap={onOpenMap}
          testID="feed-card"
        />
      ))}
    </Stack>
  );
}

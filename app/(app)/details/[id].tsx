import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useDetail } from '../../../src/hooks/useDetail';
import { useGoBack } from '../../../src/hooks/useGoBack';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { useLoadLikes } from '../../../src/hooks/useLoadLikes';
import { usePhotoFallback } from '../../../src/hooks/usePhotoFallback';
import { useColors } from '../../../src/hooks/useTheme';
import { getRatingDetail } from '../../../src/services/feedService';
import { openInMap } from '../../../src/services/locationService';
import { useAuthStore } from '../../../src/state/useAuthStore';
import { useLikeStore } from '../../../src/state/useLikeStore';
import { Avatar } from '../../../src/components/primitives/Avatar';
import { Icon } from '../../../src/components/primitives/Icon';
import { Row } from '../../../src/components/primitives/Row';
import { Screen } from '../../../src/components/primitives/Screen';
import { Stack } from '../../../src/components/primitives/Stack';
import { Text } from '../../../src/components/primitives/Text';
import { DetailStatus } from '../../../src/components/DetailStatus';
import { LikeButton } from '../../../src/components/LikeButton';
import { LikersCard } from '../../../src/components/LikersCard';
import { LocationRow } from '../../../src/components/LocationRow';
import { PhotoBox } from '../../../src/components/PhotoBox';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { StarDisplay } from '../../../src/components/StarDisplay';
import type { HomeFeedRating } from '../../../src/types/Feed';
import { formatDate } from '../../../src/utils/formatDate';

/** Een andere rating begint met een leeg scherm, bovenaan. Zo staat er nooit even de vorige (Story_023, AC5). */
export default function DetailScreen() {
  const { id, likers } = useLocalSearchParams<{ id: string; likers?: string }>();
  return <RatingPage key={id} id={id} showLikers={likers !== undefined} />;
}

/** Een rating met grote foto en volledig commentaar. Wat ontbreekt, valt weg zonder leeg vak (Story_023, AC1 en AC2). */
function RatingPage({ id, showLikers }: { id: string; showLikers: boolean }) {
  const { t } = useLanguage();
  const goBack = useGoBack();
  const { detail, isMissing, error, retry } = useDetail(useCallback(() => getRatingDetail(id), [id]), 'errors.ratingLoad');

  return (
    <Screen padding="lg" testID="detail-screen">
      <Stack gap="lg">
        <ScreenHeader title={t('detail.header')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="detail-back" />
        {detail !== undefined ? (
          <RatingInfo rating={detail} showLikers={showLikers} />
        ) : (
          <DetailStatus
            isMissing={isMissing}
            missingTitle={t('detail.notFound')}
            missingText={t('detail.notFoundText')}
            error={error}
            onRetry={retry}
            testID="detail"
          />
        )}
      </Stack>
    </Screen>
  );
}

/** De inhoud van de rating zelf. De eigen foto komt uit de store, zodat een net gewijzigde foto meteen klopt (Story_016). */
function RatingInfo({ rating, showLikers }: { rating: HomeFeedRating; showLikers: boolean }) {
  const { t } = useLanguage();
  const colors = useColors();
  const myUserId = useAuthStore((state) => state.user?.id);
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
  const photo = usePhotoFallback(rating.imageUri);
  const isMine = rating.userId === myUserId;
  const [isLikersOpen, setIsLikersOpen] = useState(showLikers);
  const hasLikes = useLikeStore((state) => (state.likes[rating.id]?.count ?? 0) > 0);
  useLoadLikes([rating]);
  // Het scherm blijft bestaan. Daarom telt bij elk bezoek opnieuw hoe je het opende (Story_025, AC4).
  useFocusEffect(useCallback(() => setIsLikersOpen(showLikers), [showLikers]));
  const authorName = rating.authorName ?? t('common.unknown');
  const beerDetails = [rating.beer.brewery, rating.beer.style].filter((part) => part !== undefined).join(' · ');

  return (
    <Stack gap="lg">
      {photo.uri !== undefined && (
        <PhotoBox
          uri={photo.uri}
          aspectRatio={4 / 3}
          accessibilityLabel={t('ratings.photoOf', { beer: rating.beer.name })}
          onError={photo.onError}
          testID="detail-photo"
        />
      )}
      <Stack gap="sm">
        <Text size="xl" weight="bold" accessibilityRole="header" testID="detail-beer-name">{rating.beer.name}</Text>
        {beerDetails !== '' && <Text color={colors.textSecondary} testID="detail-beer-info">{beerDetails}</Text>}
        <StarDisplay score={rating.score} testID="detail-stars" />
      </Stack>
      <Row gap="md">
        <Avatar name={authorName} uri={isMine ? myAvatarUri : rating.authorAvatarUri} size="md" testID="detail-avatar" />
        <Stack flex={1} testID="detail-author">
          <Text weight="bold">{isMine ? t('common.you') : authorName}</Text>
          <Text color={colors.textSecondary}>{formatDate(rating.createdAt)}</Text>
        </Stack>
      </Row>
      {rating.review !== undefined && <Text testID="detail-review">{t('common.quote', { text: rating.review })}</Text>}
      {rating.cafe !== undefined && (
        <Row gap="sm">
          <Icon name="location-outline" size={20} color={colors.textSecondary} />
          <Stack flex={1}>
            <Text testID="detail-cafe">{`${rating.cafe.name}, ${rating.cafe.city}`}</Text>
          </Stack>
        </Row>
      )}
      {rating.location !== undefined && <LocationRow location={rating.location} onOpenMap={openInMap} testID="detail-location" />}
      <LikeButton rating={rating} isExpanded={isLikersOpen} onCountPress={() => setIsLikersOpen(!isLikersOpen)} testID="detail-like" />
      {hasLikes && isLikersOpen && <LikersCard ratingId={rating.id} testID="detail-likers" />}
    </Stack>
  );
}

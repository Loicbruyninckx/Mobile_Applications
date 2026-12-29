import { useLanguage } from '../hooks/useLanguage';
import { usePhotoFallback } from '../hooks/usePhotoFallback';
import { useColors, useIsLargeText } from '../hooks/useTheme';
import type { RatingLocation } from '../types/Location';
import type { FeedRating } from '../types/Rating';
import { formatTimeAgo } from '../utils/formatDate';
import { Avatar } from './primitives/Avatar';
import { Card } from './primitives/Card';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { ExpandableText } from './ExpandableText';
import { LikeButton } from './LikeButton';
import { LocationRow } from './LocationRow';
import { OpenRatingButton } from './OpenRatingButton';
import { PhotoBox } from './PhotoBox';
import { StarDisplay } from './StarDisplay';

interface FeedCardProps {
  rating: FeedRating;
  imageUri?: string;
  /** De profielfoto van de auteur (Story_016, AC1). */
  avatarUri?: string;
  groupLabel?: string;
  isMine?: boolean;
  /** Opent het detailscherm van de rating (Story_023, AC1). */
  onOpen: () => void;
  /** Toont wie de rating leuk vindt (Story_025, AC4). */
  onShowLikers: () => void;
  /** Opent de locatie van de rating op een kaart (Story_005, AC6). */
  onOpenMap: (location: RatingLocation) => Promise<void>;
  testID?: string;
}

function details(rating: FeedRating, groupLabel?: string): string[] {
  const cafe = rating.cafe !== undefined ? `@ ${rating.cafe.name}, ${rating.cafe.city}` : undefined;
  return [rating.beer.style, cafe, groupLabel].filter((part) => part !== undefined).filter((part) => part !== '');
}

/** Een rating in de feed, met de profielfoto van de auteur. Een tik opent haar (Story_023). Bij grote letters staat de score onder de tekst (Story_014, AC7). */
export function FeedCard({ rating, imageUri, avatarUri, groupLabel, isMine = false, onOpen, onShowLikers, onOpenMap, testID }: FeedCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  const authorName = rating.authorName ?? t('common.unknown');
  const timeAgo = formatTimeAgo(rating.createdAt);
  const beerDetails = details(rating, groupLabel);
  const photo = usePhotoFallback(imageUri);
  const id = (suffix: string) => (testID !== undefined ? `${testID}-${suffix}` : undefined);

  const avatar = <Avatar name={authorName} uri={avatarUri} size="md" testID={id('avatar')} />;
  const author = (
    <Text color={colors.textSecondary}>
      <Text weight="bold">{isMine ? t('common.you') : authorName}</Text>
      {` · ${timeAgo}`}
    </Text>
  );
  const text = (
    <>
      <Text size="lg" weight="bold" font="display" testID={id('beer-name')}>
        {rating.beer.name}
      </Text>
      {beerDetails.length > 0 && <Text color={colors.textSecondary}>{beerDetails.join(' · ')}</Text>}
    </>
  );
  const review = rating.review !== undefined && (
    <ExpandableText text={t('common.quote', { text: rating.review })} onPress={onOpen} testID={id('review')} />
  );

  const openButton = { rating, authorName: rating.authorName, details: [...beerDetails, timeAgo], onPress: onOpen, testID: id('open') };
  const score = <StarDisplay score={rating.score} testID={id('stars')} />;
  const location = rating.location !== undefined && (
    <LocationRow location={rating.location} onOpenMap={onOpenMap} testID={id('location')} />
  );

  const likes = <LikeButton rating={rating} onCountPress={onShowLikers} testID={id('like')} />;

  if (photo.uri !== undefined) {
    return (
      <Card testID={testID}>
        <Stack padding="sm" gap="sm">
          <OpenRatingButton {...openButton}>
            <Stack gap="sm">
              <PhotoBox
                uri={photo.uri}
                aspectRatio={4 / 3}
                accessibilityLabel={t('ratings.photoOf', { beer: rating.beer.name })}
                onError={photo.onError}
                testID={id('photo')}
              >
                <Row justify="flex-end">
                  {score}
                </Row>
              </PhotoBox>
              <Row gap="md" align="flex-start">
                {avatar}
                <Stack flex={1} gap="none">
                  {author}
                  {text}
                </Stack>
              </Row>
            </Stack>
          </OpenRatingButton>
          {review}
          {location}
          {likes}
        </Stack>
      </Card>
    );
  }

  return (
    <Card testID={testID}>
      <Stack padding="md" gap="sm">
        <OpenRatingButton {...openButton}>
          <Row gap="md" align="flex-start">
            {avatar}
            <Stack flex={1} gap="none">
              {author}
              {text}
              {isLargeText && score}
            </Stack>
            {!isLargeText && score}
          </Row>
        </OpenRatingButton>
        {review}
        {location}
        {likes}
      </Stack>
    </Card>
  );
}

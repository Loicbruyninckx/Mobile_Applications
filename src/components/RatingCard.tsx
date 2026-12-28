import { StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { usePhotoFallback } from '../hooks/usePhotoFallback';
import { createThemedStyles, useColors, useIsLargeText } from '../hooks/useTheme';
import { formatDate } from '../utils/formatDate';
import type { RatingLocation } from '../types/Location';
import type { MyRating, RatingWithDetails } from '../types/Rating';
import { Card } from './primitives/Card';
import { Divider } from './primitives/Divider';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { ExpandableText } from './ExpandableText';
import { LocationRow } from './LocationRow';
import { OpenRatingButton } from './OpenRatingButton';
import { PhotoBox } from './PhotoBox';
import { StarDisplay } from './StarDisplay';

interface RatingCardProps {
  rating: MyRating;
  rank?: number;
  variant?: 'hero' | 'row';
  showDate?: boolean;
  /** Je eigen naam, voor het label van de knop. */
  authorName?: string;
  /** Opent het detailscherm van de rating (Story_023, AC1). */
  onOpen: () => void;
  /** Opent de locatie van de rating op een kaart (Story_005, AC6). */
  onOpenMap: (location: RatingLocation) => Promise<void>;
  testID?: string;
}

function subtitle(rating: RatingWithDetails, showDate: boolean): string[] {
  const cafe = rating.cafe !== undefined ? `${rating.cafe.name}, ${rating.cafe.city}` : undefined;
  const date = showDate ? formatDate(rating.createdAt) : undefined;
  return [rating.beer.style, cafe, date].filter((part) => part !== undefined);
}

/** Een van je eigen ratings, groot (`hero`) of als rij. Een tik opent haar (Story_023). Bij grote letters staat de score onder de tekst (Story_014, AC7). */
export function RatingCard({ rating, rank, variant = 'row', showDate = false, authorName, onOpen, onOpenMap, testID }: RatingCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const styles = useStyles();
  const isLargeText = useIsLargeText();
  const details = subtitle(rating, showDate);
  const photo = usePhotoFallback(rating.imageUri);
  const childID = (suffix: string) => (testID !== undefined ? `${testID}-${suffix}` : undefined);

  const beerName = (
    <Text size={variant === 'hero' ? 'xl' : 'lg'} weight="bold" font="display" testID={childID('beer-name')}>
      {rating.beer.name}
    </Text>
  );
  const detailsText = details.length > 0 && <Text color={colors.textSecondary}>{details.join(' · ')}</Text>;
  const review = rating.review !== undefined && (
    <ExpandableText text={t('common.quote', { text: rating.review })} color={colors.textSecondary} onPress={onOpen} testID={childID('review')} />
  );

  const location = rating.location !== undefined && (
    <LocationRow location={rating.location} onOpenMap={onOpenMap} testID={childID('location')} />
  );

  const photoProps = {
    uri: photo.uri,
    accessibilityLabel: t('ratings.photoOf', { beer: rating.beer.name }),
    onError: photo.onError,
    testID: childID('photo'),
  };

  const plainScore = <StarDisplay score={rating.score} variant="plain" testID={childID('stars')} />;

  const rankLabel = rank !== undefined ? t('ratings.rank', { rank }) : undefined;
  const openButton = { rating, authorName, details: [rankLabel, ...details], onPress: onOpen, testID: childID('open') };

  if (variant === 'hero') {
    return (
      <Card variant="raised" testID={testID}>
        <Stack padding="lg" gap="md">
          <OpenRatingButton {...openButton}>
            <Stack gap="lg">
              <Row justify="space-between" align="flex-start">
                <Text size="xxl" weight="bold" color={colors.accent}>#{rank ?? 1}</Text>
                <StarDisplay score={rating.score} testID={childID('stars')} />
              </Row>
              {photo.uri !== undefined && <PhotoBox {...photoProps} aspectRatio={4 / 3} />}
              <Stack>
                {beerName}
                {detailsText}
              </Stack>
            </Stack>
          </OpenRatingButton>
          {review}
          {location}
        </Stack>
      </Card>
    );
  }

  return (
    <Stack testID={testID}>
      <View style={styles.row}>
        <OpenRatingButton {...openButton}>
          <Row gap="md">
            {rank !== undefined && (
              <View style={styles.rank}>
                <Text size="xl" weight="bold" color={colors.textMuted}>{rank}</Text>
              </View>
            )}
            {photo.uri !== undefined ? (
              <PhotoBox {...photoProps} size={52} />
            ) : (
              <View style={styles.thumb}>
                <Icon name="beer-outline" size={24} color={colors.textSecondary} />
              </View>
            )}
            <Stack flex={1}>
              {beerName}
              {detailsText}
              {isLargeText && plainScore}
            </Stack>
            {!isLargeText && plainScore}
          </Row>
        </OpenRatingButton>
        {review}
        {location}
      </View>
      <Divider />
    </Stack>
  );
}

const useStyles = createThemedStyles(({ colors, outline }) =>
  StyleSheet.create({
    row: { paddingVertical: 16, gap: 8 },
    rank: { minWidth: 32 },
    thumb: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: colors.surfaceRaised,
      ...outline,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);

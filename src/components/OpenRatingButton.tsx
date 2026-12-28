import { StyleSheet } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import type { RatingWithDetails } from '../types/Rating';
import { formatScore } from '../utils/formatScore';
import { FocusPressable } from './primitives/FocusPressable';

interface OpenRatingButtonProps {
  rating: RatingWithDetails;
  /** Ontbreekt als het profiel niet te lezen is. */
  authorName?: string;
  /** Wat er nog op de kaart staat, zoals het café en het tijdstip. Het label vervangt voor de schermlezer alle tekst in de knop (review N73). */
  details: (string | undefined)[];
  onPress: () => void;
  children: React.ReactNode;
  testID?: string;
}

/**
 * Het deel van een kaart dat de rating opent (Story_023, AC1). De kaart zelf is geen knop,
 * want eronder staan nog andere knoppen, zoals "Meer tonen" en "Open in kaart". Een knop in een knop werkt niet.
 */
export function OpenRatingButton({ rating, authorName, details, onPress, children, testID }: OpenRatingButtonProps) {
  const { t } = useLanguage();
  const label = t('detail.open', {
    name: authorName ?? t('common.unknown'),
    beer: rating.beer.name,
    score: formatScore(rating.score),
  });

  return (
    <FocusPressable
      onPress={onPress}
      ringRadius={18}
      style={styles.base}
      accessibilityRole="button"
      accessibilityLabel={[label, ...details.filter((detail) => detail !== undefined && detail !== '')].join(', ')}
      testID={testID}
    >
      {children}
    </FocusPressable>
  );
}

// De ruimte rondom houdt de focusrand van de tekst weg. De marge heft ze op, zodat alles op zijn plaats blijft.
const styles = StyleSheet.create({ base: { minHeight: 48, padding: 8, margin: -8 } });

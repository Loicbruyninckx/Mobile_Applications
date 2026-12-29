import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useIsLargeText } from '../hooks/useTheme';
import type { TopBeer } from '../types/Home';
import { layoutTopBeers, TOP_BEER_GAP } from '../utils/topBeerLayout';
import { TopBeerCard } from './TopBeerCard';

interface TopBeerRowProps {
  topBeers: TopBeer[];
  /** Toont wie dit bier ratete (Story_024, AC1). */
  onOpen: (top: TopBeer) => void;
  testID?: string;
}

/**
 * De toppers van de week naast elkaar. Een stuk van de volgende kaart toont dat er meer is (Story_020 en Story_029).
 * Bij grote letters zijn de kaarten breder en is er minder van de volgende te zien (Story_014, AC7).
 */
export function TopBeerRow({ topBeers, onOpen, testID }: TopBeerRowProps) {
  const isLargeText = useIsLargeText();
  const [rowWidth, setRowWidth] = useState(0);
  const { cardWidth } = layoutTopBeers(rowWidth, topBeers.length, isLargeText ? 240 : 172, isLargeText ? 0.2 : 0.4);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      // Een scherm dat niet in beeld is, meldt op web breedte 0. Die telt niet.
      onLayout={({ nativeEvent }) => nativeEvent.layout.width > 0 && setRowWidth(nativeEvent.layout.width)}
      testID={testID !== undefined ? `${testID}-row` : undefined}
    >
      {topBeers.map((top) => (
        <TopBeerCard key={top.beer.id} top={top} width={cardWidth} onPress={() => onOpen(top)} testID={`top-beer-${top.rank}`} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: 'row', alignItems: 'flex-start', gap: TOP_BEER_GAP },
});

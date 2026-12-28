import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLanguage } from '../hooks/useLanguage';
import { useIsLargeText } from '../hooks/useTheme';
import type { TopBeer } from '../types/Home';
import { layoutTopBeers, TOP_BEER_GAP } from '../utils/topBeerLayout';
import { BackButton } from './BackButton';
import { TopBeerCard } from './TopBeerCard';

/** Aan het einde kan de browser een fractie van een pixel tekortkomen. */
const END_MARGIN = 4;
const ARROW_SIZE = 48;
/** De ruimte tussen de rand van de kaart en haar foto. */
const PHOTO_INSET = 8;

interface TopBeerRowProps {
  topBeers: TopBeer[];
  /** Toont wie dit bier ratete (Story_024, AC1). */
  onOpen: (top: TopBeer) => void;
  testID?: string;
}

/**
 * De toppers van de week naast elkaar, met een pijl zolang er rechts meer is (Story_020, BR-73).
 * Bij grote letters zijn de kaarten breder en is er minder van de volgende te zien (Story_014, AC7).
 */
export function TopBeerRow({ topBeers, onOpen, testID }: TopBeerRowProps) {
  const { t } = useLanguage();
  const isLargeText = useIsLargeText();
  const scroller = useRef<ScrollView>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [offset, setOffset] = useState(0);

  const { cardWidth, visibleCount } = layoutTopBeers(rowWidth, topBeers.length, isLargeText ? 240 : 172, isLargeText ? 0.2 : 0.4);
  const hasMore = rowWidth > 0 && contentWidth - rowWidth - offset > END_MARGIN;

  /** Schuift door met het aantal kaarten dat volledig zichtbaar is (AC2). */
  const showNext = () => {
    const stride = cardWidth + TOP_BEER_GAP;
    scroller.current?.scrollTo({ x: (Math.round(offset / stride) + visibleCount) * stride, animated: true });
  };

  return (
    <View>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        // Een scherm dat niet in beeld is, meldt op web breedte 0. Die telt niet.
        onLayout={({ nativeEvent }) => nativeEvent.layout.width > 0 && setRowWidth(nativeEvent.layout.width)}
        onContentSizeChange={(width) => width > 0 && setContentWidth(width)}
        onScroll={({ nativeEvent }) => setOffset(nativeEvent.contentOffset.x)}
        scrollEventThrottle={16}
        testID={testID !== undefined ? `${testID}-row` : undefined}
      >
        {topBeers.map((top) => (
          <TopBeerCard key={top.beer.id} top={top} width={cardWidth} onPress={() => onOpen(top)} testID={`top-beer-${top.rank}`} />
        ))}
      </ScrollView>
      {hasMore && (
        <View style={[styles.arrow, { top: cardWidth / 2 - ARROW_SIZE / 2 }]}>
          <BackButton icon="chevron-forward" label={t('home.topNext')} onPress={showNext} testID={testID !== undefined ? `${testID}-next` : undefined} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexDirection: 'row', alignItems: 'flex-start', gap: TOP_BEER_GAP },
  arrow: { position: 'absolute', right: -PHOTO_INSET },
});

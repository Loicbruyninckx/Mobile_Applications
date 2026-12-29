export const TOP_BEER_GAP = 16;

interface TopBeerLayout {
  cardWidth: number;
  /** Hoeveel kaarten volledig passen. Met zoveel schuift een tik op de pijl door. */
  visibleCount: number;
}

/**
 * Kiest de breedte van de kaarten in "Toppers deze week" (Story_020, AC1).
 * Past alles op de gewone breedte, dan blijft die. Anders worden de kaarten net zo breed dat er een aantal volledig past,
 * minstens één, met een stuk van de volgende. Zo is op elke schermbreedte te zien dat er meer is.
 *
 * @param peek Het deel van de volgende kaart dat zichtbaar is, van 0 tot 1.
 */
export function layoutTopBeers(rowWidth: number, cardCount: number, normalWidth: number, peek: number): TopBeerLayout {
  const totalWidth = cardCount * normalWidth + (cardCount - 1) * TOP_BEER_GAP;
  if (rowWidth <= 0 || cardCount <= 1 || totalWidth <= rowWidth) return { cardWidth: normalWidth, visibleCount: Math.max(1, cardCount) };

  const visibleCount = Math.max(1, Math.floor((rowWidth - peek * normalWidth) / (normalWidth + TOP_BEER_GAP)));
  return { cardWidth: (rowWidth - visibleCount * TOP_BEER_GAP) / (visibleCount + peek), visibleCount };
}

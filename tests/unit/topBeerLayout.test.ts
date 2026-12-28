import { describe, expect, it } from 'vitest';
import { layoutTopBeers, TOP_BEER_GAP } from '../../src/utils/topBeerLayout';

/** Hoeveel er van de eerste niet-volledige kaart te zien is, als deel van haar breedte. */
function visiblePart(rowWidth: number, { cardWidth, visibleCount }: ReturnType<typeof layoutTopBeers>): number {
  return (rowWidth - visibleCount * (cardWidth + TOP_BEER_GAP)) / cardWidth;
}

describe('De breedte van de toppers (Story_020, AC1)', () => {
  it('past alles, dan blijft de gewone breedte', () => {
    expect(layoutTopBeers(360, 2, 172, 0.4)).toEqual({ cardWidth: 172, visibleCount: 2 });
    expect(layoutTopBeers(320, 1, 172, 0.4)).toEqual({ cardWidth: 172, visibleCount: 1 });
  });

  it('zolang de rij niet gemeten is, geldt de gewone breedte', () => {
    expect(layoutTopBeers(0, 5, 172, 0.4).cardWidth).toBe(172);
  });

  it('één pixel te weinig, dan is er een stuk van de volgende kaart te zien', () => {
    expect(visiblePart(359, layoutTopBeers(359, 2, 172, 0.4))).toBeCloseTo(0.4);
  });

  it.each([[172, 0.4], [240, 0.2]])('op elke schermbreedte is er een stuk van de volgende kaart te zien (kaart %i, deel %f)', (normal, peek) => {
    for (let rowWidth = 240; rowWidth <= 1600; rowWidth += 1) {
      const layout = layoutTopBeers(rowWidth, 5, normal, peek);
      const isAllVisible = 5 * normal + 4 * TOP_BEER_GAP <= rowWidth;
      if (isAllVisible) expect(layout.cardWidth).toBe(normal);
      else {
        expect(visiblePart(rowWidth, layout)).toBeCloseTo(peek);
        expect(layout.visibleCount).toBeLessThan(5);
      }
    }
  });
});

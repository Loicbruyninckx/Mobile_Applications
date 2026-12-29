import { describe, expect, it } from 'vitest';
import { feedPeriodStart } from '../../src/utils/feedPeriod';

const NOW = new Date('2026-12-29T12:00:00Z');

describe('De periode van de feed op Home (Story_029)', () => {
  it.each([
    ['day', '2026-12-28T12:00:00.000Z'],
    ['week', '2026-12-22T12:00:00.000Z'],
    ['month', '2026-11-29T12:00:00.000Z'],
    ['year', '2025-12-29T12:00:00.000Z'],
  ] as const)('%s telt terug vanaf nu', (period, start) => {
    expect(feedPeriodStart(period, NOW)?.toISOString()).toBe(start);
  });

  it('altijd heeft geen begin', () => {
    expect(feedPeriodStart('all', NOW)).toBeUndefined();
  });
});

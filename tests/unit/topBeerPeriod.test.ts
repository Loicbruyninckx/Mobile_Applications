import { describe, expect, it } from 'vitest';
import { topBeerPeriodStart, weekStartOf } from '../../src/utils/topBeerPeriod';

const NOW = new Date('2026-12-28T12:00:00Z');
const WEEK_START = '2026-12-21T12:00:00.000Z';
const startOf = (since?: string) => topBeerPeriodStart(since, NOW).toISOString();

describe('Het begin van de periode van een topper (Story_024, BR-81 en AC3)', () => {
  it('de week begint precies 7 dagen geleden', () => {
    expect(weekStartOf(NOW).toISOString()).toBe(WEEK_START);
  });

  it('het begin van Home geldt, ook als Home al even openstaat', () => {
    expect(startOf('2026-12-21T09:30:00.123Z')).toBe('2026-12-21T09:30:00.123Z');
  });

  it.each([undefined, '', 'onzin', '2020-01-01T00:00:00Z', '2027-06-01T00:00:00Z'])('zonder bruikbaar begin (%s) zijn het de laatste 7 dagen', (since) => {
    expect(startOf(since)).toBe(WEEK_START);
  });
});

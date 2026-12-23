import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatDayPart, formatTimeAgo } from '../../src/utils/formatDate';
import { formatScore } from '../../src/utils/formatScore';

/** Woensdag, 's middags in UTC. Zo valt de datum in elke gewone tijdzone op dezelfde dag. */
const NOW = new Date('2026-12-23T12:00:00Z');
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('formatDate', () => {
  it('toont dag, korte maand en jaar in het Nederlands', () => {
    expect(formatDate('2026-12-23T12:00:00Z')).toBe('23 dec 2026');
    expect(formatDate('2026-05-01T12:00:00Z')).toBe('1 mei 2026');
  });

  it('geeft een lege tekst bij een lege of foute datum', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate('geen datum')).toBe('');
  });
});

describe('formatTimeAgo', () => {
  it.each([
    [0, 'net'],
    [MINUTE - 1, 'net'],
    [MINUTE, '1 min'],
    [HOUR - 1, '59 min'],
    [HOUR, '1 u'],
    [DAY - 1, '23 u'],
    [DAY, 'gisteren'],
    [2 * DAY, '2 d'],
    [7 * DAY - 1, '6 d'],
    [7 * DAY, '16 dec 2026'],
  ])('%i ms geleden is "%s"', (ago, expected) => {
    expect(formatTimeAgo(new Date(NOW.getTime() - ago).toISOString())).toBe(expected);
  });

  it('geeft "net" als de klok van het toestel achterloopt, en een lege tekst bij een foute datum', () => {
    expect(formatTimeAgo(new Date(NOW.getTime() + HOUR).toISOString())).toBe('net');
    expect(formatTimeAgo('')).toBe('');
  });
});

describe('formatDayPart', () => {
  it.each([
    [0, 'Woensdagnacht'],
    [5, 'Woensdagnacht'],
    [6, 'Woensdagochtend'],
    [12, 'Woensdagmiddag'],
    [18, 'Woensdagavond'],
    [23, 'Woensdagavond'],
  ])('om %i uur is het %s', (hour, expected) => {
    expect(formatDayPart(new Date(2026, 11, 23, hour))).toBe(expected);
  });
});

describe('formatScore', () => {
  it.each([
    [4, '4'],
    [4.5, '4,5'],
    [3.333, '3,3'],
    [4.25, '4,3'],
    [0, '0'],
  ])('%d wordt "%s"', (score, expected) => {
    expect(formatScore(score)).toBe(expected);
  });
});

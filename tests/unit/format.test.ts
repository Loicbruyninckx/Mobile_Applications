import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changeLanguage, formatLocalDate, formatNumber, type Language } from '../../src/i18n';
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
  changeLanguage('nl');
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

describe('in het Frans en het Engels (Story_015, AC5)', () => {
  it.each<[Language, string, string, string[], string]>([
    ['nl', '4,5', '23 dec 2026', ['net', '5 min', '3 u', 'gisteren', '2 d'], 'Woensdagavond'],
    ['fr', '4,5', '23 déc. 2026', ["à l'instant", '5 min', '3 h', 'hier', '2 j'], 'Mercredi soir'],
    ['en', '4.5', '23 Dec 2026', ['just now', '5 min', '3 h', 'yesterday', '2 d'], 'Wednesday evening'],
  ])('in %s kloppen score, datum, tijd en dagdeel', (language, score, date, times, dayPart) => {
    changeLanguage(language);
    expect(formatScore(4.5)).toBe(score);
    expect(formatNumber(9.5)).toBe(score.replace('4', '9'));
    expect(formatDate(NOW.toISOString())).toBe(date);
    const ago = [0, 5 * MINUTE, 3 * HOUR, DAY, 2 * DAY];
    expect(ago.map((ms) => formatTimeAgo(new Date(NOW.getTime() - ms).toISOString()))).toEqual(times);
    expect(formatDayPart(new Date(2026, 11, 23, 20))).toBe(dayPart);
  });

  it('de eerste dag van de maand is "1er" in het Frans, en alleen daar (review N58)', () => {
    const dates = [new Date(2026, 1, 1), new Date(2026, 1, 11), new Date(2026, 1, 21)];
    changeLanguage('fr');
    expect(dates.map((date) => formatLocalDate(date, 'short'))).toEqual(['1er févr. 2026', '11 févr. 2026', '21 févr. 2026']);
    changeLanguage('en');
    expect(formatLocalDate(dates[0] ?? NOW, 'short')).toBe('1 Feb 2026');
  });

  it.each<[Language, string]>([
    ['nl', 'Zaterdagnacht'],
    ['fr', 'Samedi dans la nuit'],
    ['en', 'Early Saturday'],
  ])('zaterdag om 1 uur is in %s "%s" (review N61)', (language, expected) => {
    changeLanguage(language);
    expect(formatDayPart(new Date(2026, 11, 26, 1))).toBe(expected);
  });

  it.each<[Language, string]>([
    ['nl', '28 december 2026'],
    ['fr', '28 décembre 2026'],
    ['en', '28 December 2026'],
  ])('de versiedatum in %s is "%s"', (language, expected) => {
    changeLanguage(language);
    expect(formatLocalDate(new Date(2026, 11, 28), 'long')).toBe(expected);
  });
});

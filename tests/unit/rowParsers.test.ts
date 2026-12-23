import { describe, expect, it } from 'vitest';
import {
  readNestedRow,
  readNestedRows,
  readOptionalNumber,
  readOptionalString,
  readString,
  toBeer,
  toCafe,
  toContainsFilter,
  toGroup,
  toLikePattern,
  toRating,
  toScore,
} from '../../src/services/rowParsers';

/** Supabase stuurt `null` voor een lege kolom. Daarom staat het hier in de testdata. */
const EMPTY = null;

describe('losse waarden lezen', () => {
  it('readString geeft de tekst, en een lege tekst bij een ontbrekende of foute waarde', () => {
    expect(readString({ name: 'Duvel' }, 'name')).toBe('Duvel');
    for (const row of [{}, { name: EMPTY }, { name: undefined }, { name: 5 }, { name: {} }, { name: ['Duvel'] }]) {
      expect(readString(row, 'name')).toBe('');
    }
  });

  it('readOptionalString geeft undefined bij een lege, ontbrekende of foute waarde', () => {
    expect(readOptionalString({ style: 'Tripel' }, 'style')).toBe('Tripel');
    for (const row of [{}, { style: EMPTY }, { style: '' }, { style: 5 }, { style: true }]) {
      expect(readOptionalString(row, 'style')).toBeUndefined();
    }
  });

  it('readOptionalNumber leest een getal, ook als tekst, en 0 telt mee', () => {
    expect(readOptionalNumber({ abv: 8.5 }, 'abv')).toBe(8.5);
    expect(readOptionalNumber({ abv: '8.5' }, 'abv')).toBe(8.5);
    expect(readOptionalNumber({ abv: 0 }, 'abv')).toBe(0);
    expect(readOptionalNumber({ abv: '0' }, 'abv')).toBe(0);
  });

  it('readOptionalNumber geeft undefined bij een lege of foute waarde', () => {
    for (const row of [{}, { abv: EMPTY }, { abv: '' }, { abv: 'abc' }, { abv: '8,5' }, { abv: 'Infinity' }, { abv: true }]) {
      expect(readOptionalNumber(row, 'abv')).toBeUndefined();
    }
  });

  it('toScore aanvaardt alleen de getallen 1 tot 5', () => {
    expect([1, 2, 3, 4, 5].map(toScore)).toEqual([1, 2, 3, 4, 5]);
    for (const value of [0, 6, -1, 3.5, '4', EMPTY, undefined, Number.NaN]) {
      expect(toScore(value)).toBeUndefined();
    }
  });
});

describe('geneste rijen lezen', () => {
  it('readNestedRow geeft het object, en undefined bij iets anders', () => {
    expect(readNestedRow({ beer: { id: 'b1' } }, 'beer')).toEqual({ id: 'b1' });
    for (const row of [{}, { beer: EMPTY }, { beer: 'b1' }, { beer: [{ id: 'b1' }] }]) {
      expect(readNestedRow(row, 'beer')).toBeUndefined();
    }
  });

  it('readNestedRows slaat foute elementen over, en geeft een lege lijst als het geen lijst is', () => {
    expect(readNestedRows({ shares: [{ id: 'a' }, EMPTY, 'x', 5, { id: 'b' }] }, 'shares')).toEqual([{ id: 'a' }, { id: 'b' }]);
    for (const row of [{}, { shares: EMPTY }, { shares: { id: 'a' } }]) {
      expect(readNestedRows(row, 'shares')).toEqual([]);
    }
  });
});

describe('rijen omzetten', () => {
  it('toBeer leest elke kolom, met alcohol als tekst zoals Postgres dat kan sturen', () => {
    const row = { id: 'b1', name: 'Duvel', brewery: 'Moortgat', style: 'Blond', abv: '8.5', created_by: 'u1', created_at: '2026-01-01' };
    expect(toBeer(row)).toEqual({
      id: 'b1',
      name: 'Duvel',
      brewery: 'Moortgat',
      style: 'Blond',
      abv: 8.5,
      createdBy: 'u1',
      createdAt: '2026-01-01',
    });
  });

  it('toBeer laat lege optionele velden weg', () => {
    const beer = toBeer({ id: 'b1', name: 'Duvel', brewery: EMPTY, style: '', abv: EMPTY, created_by: EMPTY, created_at: '2026-01-01' });
    expect(beer).toEqual({ id: 'b1', name: 'Duvel', createdAt: '2026-01-01' });
  });

  it('toCafe en toGroup lezen elke kolom, en geven lege teksten bij een lege rij', () => {
    expect(toCafe({ id: 'c1', name: 'De Kroeg', city: 'Leuven', created_by: 'u1', created_at: '2026-01-01' })).toEqual({
      id: 'c1',
      name: 'De Kroeg',
      city: 'Leuven',
      createdBy: 'u1',
      createdAt: '2026-01-01',
    });
    expect(toCafe({})).toEqual({ id: '', name: '', city: '', createdAt: '' });

    const group = { id: 'g1', name: 'Alfa', photo_url: 'a.jpg', invite_code: 'ABC234', created_by: 'u1', created_at: '2026-01-01' };
    expect(toGroup(group)).toEqual({
      id: 'g1',
      name: 'Alfa',
      photoUrl: 'a.jpg',
      inviteCode: 'ABC234',
      createdBy: 'u1',
      createdAt: '2026-01-01',
    });
    expect(toGroup({})).toEqual({ id: '', name: '', inviteCode: '', createdBy: '', createdAt: '' });
  });

  it('toRating leest een volledige rij', () => {
    const row = {
      id: 'r1',
      user_id: 'u1',
      beer_id: 'b1',
      cafe_id: 'c1',
      score: 4,
      review: 'Lekker',
      photo_url: 'u1/a.jpg',
      latitude: 50.88,
      longitude: 4.7,
      location_label: 'Leuven',
      created_at: '2026-01-01',
    };
    expect(toRating(row)).toEqual({
      id: 'r1',
      userId: 'u1',
      beerId: 'b1',
      cafeId: 'c1',
      score: 4,
      review: 'Lekker',
      photoUrl: 'u1/a.jpg',
      location: { latitude: 50.88, longitude: 4.7, label: 'Leuven' },
      createdAt: '2026-01-01',
    });
  });

  it('toRating: een foute score wordt 1, en lege optionele velden vallen weg', () => {
    const rating = toRating({ id: 'r1', user_id: 'u1', beer_id: 'b1', cafe_id: EMPTY, score: 9, review: EMPTY, photo_url: EMPTY });
    expect(rating).toEqual({ id: 'r1', userId: 'u1', beerId: 'b1', score: 1, createdAt: '' });
  });

  it('toRating: er is alleen een locatie met beide coördinaten, ook op de evenaar', () => {
    expect(toRating({ latitude: 50.88, longitude: EMPTY }).location).toBeUndefined();
    expect(toRating({ latitude: EMPTY, longitude: 4.7, location_label: 'Leuven' }).location).toBeUndefined();
    expect(toRating({ latitude: 0, longitude: 0, location_label: EMPTY }).location).toEqual({ latitude: 0, longitude: 0 });
  });
});

describe('zoekpatronen', () => {
  it('toLikePattern maakt van %, _ en \\ gewone tekst', () => {
    expect(toLikePattern('Duvel 6,66')).toBe('Duvel 6,66');
    expect(toLikePattern('100%_\\')).toBe('100\\%\\_\\\\');
  });

  it('toContainsFilter zet de tekst tussen aanhalingstekens, voor elke kolom', () => {
    expect(toContainsFilter(['name', 'city'], 'Duvel 6,66')).toBe('name.ilike."%Duvel 6,66%",city.ilike."%Duvel 6,66%"');
    expect(toContainsFilter(['name'], 'a"b')).toBe('name.ilike."%a\\"b%"');
  });
});

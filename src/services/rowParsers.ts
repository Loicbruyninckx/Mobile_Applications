import type { Beer } from '../types/Beer';
import type { Cafe } from '../types/Cafe';
import type { Group } from '../types/Group';
import type { RatingLocation } from '../types/Location';
import type { FeedRating, Rating, RatingWithDetails, Score } from '../types/Rating';

export type Row = Record<string, unknown>;

export function readString(row: Row, key: string): string {
  const value = row[key];
  return typeof value === 'string' ? value : '';
}

export function readOptionalString(row: Row, key: string): string | undefined {
  const value = row[key];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export function readOptionalNumber(row: Row, key: string): number | undefined {
  const value = row[key];
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value !== '' && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}

/** Zo weigert de database een id dat geen uuid is, bijvoorbeeld in een getypte link. */
export const INVALID_ID = '22P02';

export const SCORES: Score[] = [1, 2, 3, 4, 5];

export function toScore(value: unknown): Score | undefined {
  return SCORES.find((score) => score === value);
}

export const BEER_COLUMNS = 'id, name, brewery, style, abv, created_by, created_at';
export const CAFE_COLUMNS = 'id, name, city, created_by, created_at';
export const GROUP_COLUMNS = 'id, name, photo_url, invite_code, created_by, created_at';
export const RATING_COLUMNS =
  'id, user_id, beer_id, cafe_id, score, review, photo_url, latitude, longitude, location_label, created_at';
export const RATING_DETAIL_COLUMNS = `${RATING_COLUMNS}, beer:beers(${BEER_COLUMNS}), cafe:cafes(${CAFE_COLUMNS})`;
/** Voor het detailscherm: ook een rating die met niemand gedeeld is (Story_023, BR-79). */
export const RATING_PAGE_COLUMNS = `${RATING_DETAIL_COLUMNS}, author:profiles(username, avatar_url), rating_shares(group_id)`;
/** Met `!inner` komen alleen gedeelde ratings mee. Een rating in meer groepen is één rij (Story_022, BR-78). */
export const FEED_RATING_COLUMNS = `${RATING_DETAIL_COLUMNS}, author:profiles(username, avatar_url), rating_shares!inner(group_id)`;

export function toBeer(row: Row): Beer {
  return {
    id: readString(row, 'id'),
    name: readString(row, 'name'),
    brewery: readOptionalString(row, 'brewery'),
    style: readOptionalString(row, 'style'),
    abv: readOptionalNumber(row, 'abv'),
    createdBy: readOptionalString(row, 'created_by'),
    createdAt: readString(row, 'created_at'),
  };
}

export function toCafe(row: Row): Cafe {
  return {
    id: readString(row, 'id'),
    name: readString(row, 'name'),
    city: readString(row, 'city'),
    createdBy: readOptionalString(row, 'created_by'),
    createdAt: readString(row, 'created_at'),
  };
}

export function toGroup(row: Row): Group {
  return {
    id: readString(row, 'id'),
    name: readString(row, 'name'),
    photoUrl: readOptionalString(row, 'photo_url'),
    inviteCode: readString(row, 'invite_code'),
    createdBy: readString(row, 'created_by'),
    createdAt: readString(row, 'created_at'),
  };
}

/** Leest de locatie van een rating. Zonder volledige coördinaten is er geen locatie, zoals bij oude ratings (Story_005, AC9). */
function toLocation(row: Row): RatingLocation | undefined {
  const latitude = readOptionalNumber(row, 'latitude');
  const longitude = readOptionalNumber(row, 'longitude');
  if (latitude === undefined || longitude === undefined) return undefined;
  return { latitude, longitude, label: readOptionalString(row, 'location_label') };
}

export function toRating(row: Row): Rating {
  return {
    id: readString(row, 'id'),
    userId: readString(row, 'user_id'),
    beerId: readString(row, 'beer_id'),
    cafeId: readOptionalString(row, 'cafe_id'),
    score: toScore(row.score) ?? 1,
    review: readOptionalString(row, 'review'),
    photoUrl: readOptionalString(row, 'photo_url'),
    location: toLocation(row),
    createdAt: readString(row, 'created_at'),
  };
}

export function readNestedRow(row: Row, key: string): Row | undefined {
  const value = row[key];
  if (typeof value !== 'object' || !value || Array.isArray(value)) return undefined;
  return Object.fromEntries(Object.entries(value));
}

export function readNestedRows(row: Row, key: string): Row[] {
  const value = row[key];
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) =>
    typeof item === 'object' && item ? [Object.fromEntries(Object.entries(item))] : [],
  );
}

/** Leest een rating met haar bier en café. Zonder bier is er niets te tonen en is het resultaat undefined. */
export function toRatingWithDetails(row: Row): RatingWithDetails | undefined {
  const beerRow = readNestedRow(row, 'beer');
  if (beerRow === undefined) return undefined;
  const cafeRow = readNestedRow(row, 'cafe');
  return { ...toRating(row), beer: toBeer(beerRow), cafe: cafeRow !== undefined ? toCafe(cafeRow) : undefined };
}

/** Leest een gedeelde rating met haar auteur en groepen, voor de feed en voor Home (Story_016 en Story_022). */
export function toFeedRating(row: Row): FeedRating | undefined {
  const rating = toRatingWithDetails(row);
  if (rating === undefined) return undefined;
  const authorRow = readNestedRow(row, 'author');
  return {
    ...rating,
    authorName: authorRow !== undefined ? readString(authorRow, 'username') : undefined,
    authorAvatarPath: authorRow !== undefined ? readOptionalString(authorRow, 'avatar_url') : undefined,
    groupIds: readNestedRows(row, 'rating_shares').map((share) => readString(share, 'group_id')),
  };
}

/**
 * Maakt van gewone tekst een patroon voor `ilike` (punt 15 van de volledige test).
 * `%`, `_` en `\` zijn daar speciale tekens en tellen zo weer als gewone tekst.
 * Een `*` kan niet: de API van Supabase leest die altijd als "eender wat". Het resultaat kan dan te ruim zijn, nooit te klein.
 */
export function toLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

/**
 * Maakt een filter voor `or()`: een van de kolommen bevat de tekst, met leestekens en al (punt 15 van de volledige test).
 * De aanhalingstekens zijn nodig omdat een komma of haakje anders bij de filter zelf hoort.
 */
export function toContainsFilter(columns: string[], text: string): string {
  const quoted = `%${toLikePattern(text)}%`.replace(/["\\]/g, '\\$&');
  return columns.map((column) => `${column}.ilike."${quoted}"`).join(',');
}

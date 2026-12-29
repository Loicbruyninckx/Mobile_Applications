import type { TranslationKey } from '../i18n';
import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { getSignedPhotoUrls } from './photoService';
import { MAX_ROWS } from './readAllRows';
import { FEED_RATING_COLUMNS, INVALID_ID, RATING_PAGE_COLUMNS, readString, type Row, toFeedRating } from './rowParsers';
import { supabase } from './supabaseClient';
import type { FeedCursor, FeedPage, FeedPageOptions, FeedSource, HomeFeedRating } from '../types/Feed';
import type { FeedRating } from '../types/Rating';

/** Hoeveel ratings een feed per keer laadt (Story_022, BR-76). */
export const FEED_PAGE_SIZE = 20;

/** Kiest alles wat in de volgorde van de feed na deze rating komt. De aanhalingstekens zijn nodig voor de tekens in de datum. */
function toAfterFilter({ createdAt, id }: FeedCursor): string {
  return `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt."${id}")`;
}

/**
 * Leest een stuk van een feed, nog zonder links naar de foto's (Story_022, BR-76 en BR-77).
 * Er wordt één rij meer gevraagd dan nodig. Komt die mee, dan is er een volgend stuk.
 */
export async function readFeedRatings(
  { groupIds, cafeId, since }: FeedSource,
  { after, count = FEED_PAGE_SIZE }: FeedPageOptions = {},
): Promise<{ ratings: FeedRating[]; nextCursor?: FeedCursor }> {
  if (groupIds.length === 0) return { ratings: [] };

  const size = Math.min(count, MAX_ROWS - 1);
  let query = supabase
    .from('ratings')
    .select(FEED_RATING_COLUMNS)
    .in('rating_shares.group_id', groupIds)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(size + 1);
  if (cafeId !== undefined) query = query.eq('cafe_id', cafeId);
  if (since !== undefined) query = query.gte('created_at', since.toISOString());
  if (after !== undefined) query = query.or(toAfterFilter(after));
  const { data, error } = await query;
  if (error) {
    throw new AppError('errors.feedLoad');
  }

  const rows: Row[] = data.slice(0, size);
  const last = rows.at(-1);
  const hasMore = data.length > size && last !== undefined;
  return {
    ratings: rows.flatMap((row) => toFeedRating(row) ?? []),
    nextCursor: hasMore ? { createdAt: readString(last, 'created_at'), id: readString(last, 'id') } : undefined,
  };
}

/**
 * Leest alle ratings uit deze groepen sinds een tijdstip, de nieuwste eerst, nog zonder links.
 * Home berekent er de toppers mee en Story_024 toont ze. Door dezelfde functie tellen ze altijd dezelfde ratings (BR-81).
 */
export async function readRatingsSince(
  groupIds: string[],
  since: Date,
  { beerId, errorKey = 'errors.weekLoad' }: { beerId?: string; errorKey?: TranslationKey } = {},
): Promise<FeedRating[]> {
  if (groupIds.length === 0) return [];

  let query = supabase
    .from('ratings')
    .select(FEED_RATING_COLUMNS)
    .in('rating_shares.group_id', groupIds)
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: false });
  if (beerId !== undefined) query = query.eq('beer_id', beerId);
  const { data, error } = await query;
  if (error) {
    throw new AppError(errorKey);
  }
  return data.flatMap((row: Row) => toFeedRating(row) ?? []);
}

/** De paden van alle foto's bij deze ratings: van het bier en van de auteur. */
export function getFeedPhotoPaths(ratings: FeedRating[]): (string | undefined)[] {
  return ratings.flatMap((rating) => [rating.photoUrl, rating.authorAvatarPath]);
}

/** Zet de links bij de ratings. Een foto zonder link ontbreekt gewoon (Story_003, AC10). */
export function addPhotoLinks(ratings: FeedRating[], signed: Map<string, string>): HomeFeedRating[] {
  const toUri = (path: string | undefined) => (path !== undefined ? signed.get(path) : undefined);
  return ratings.map((rating) => ({ ...rating, imageUri: toUri(rating.photoUrl), authorAvatarUri: toUri(rating.authorAvatarPath) }));
}

/**
 * Haalt een stuk van een feed op, de nieuwste eerst. Alleen de foto's van dit stuk krijgen een link (Story_022).
 * Controleert eerst of er een sessie is, want anders lijkt een verlopen sessie op een lege feed (Story_007, review N22).
 */
export async function getGroupFeed(source: FeedSource, options?: FeedPageOptions): Promise<FeedPage> {
  await getCurrentUserId().catch(() => {
    throw new AppError('errors.feedLoad');
  });
  const { ratings, nextCursor } = await readFeedRatings(source, options);
  return { ratings: addPhotoLinks(ratings, await getSignedPhotoUrls(getFeedPhotoPaths(ratings))), nextCursor };
}

/**
 * Haalt één rating op voor het detailscherm, ook een eigen rating die met niemand gedeeld is (Story_023, AC1).
 * De database geeft alleen wat je mag zien (BR-79). Undefined betekent weg, geen toegang of een ongeldig id: de app zegt niet welke (BR-80).
 */
export async function getRatingDetail(ratingId: string): Promise<HomeFeedRating | undefined> {
  // Zonder sessie lijkt elke rating verdwenen.
  await getCurrentUserId().catch(() => {
    throw new AppError('errors.ratingLoad');
  });
  const { data, error } = await supabase.from('ratings').select(RATING_PAGE_COLUMNS).eq('id', ratingId).maybeSingle();
  if (error?.code === INVALID_ID) return undefined;
  if (error) {
    throw new AppError('errors.ratingLoad');
  }
  const rating = data ? toFeedRating(data) : undefined;
  if (rating === undefined) return undefined;
  const [withLinks] = addPhotoLinks([rating], await getSignedPhotoUrls(getFeedPhotoPaths([rating])));
  return withLinks;
}

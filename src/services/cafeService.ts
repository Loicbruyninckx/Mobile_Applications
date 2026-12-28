import { AppError } from '../i18n/AppError';
import { getMyGroups } from './groupService';
import { getSignedPhotoUrls } from './photoService';
import { addPhotoLinks, getFeedPhotoPaths, readFeedRatings } from './feedService';
import { MAX_ROWS, readAllRows } from './readAllRows';
import { CAFE_COLUMNS, readOptionalNumber, toCafe } from './rowParsers';
import { supabase } from './supabaseClient';
import type { Cafe, CafeDetail } from '../types/Cafe';

/** Zo weigert de database een id dat geen uuid is, bijvoorbeeld in een getypte link. */
const INVALID_ID = '22P02';

/** Leest een café. Undefined betekent dat het niet bestaat (Story_021, AC4). */
async function readCafe(cafeId: string): Promise<Cafe | undefined> {
  const { data, error } = await supabase.from('cafes').select(CAFE_COLUMNS).eq('id', cafeId).maybeSingle();
  if (error?.code === INVALID_ID) return undefined;
  if (error) {
    throw new AppError('errors.cafeLoad');
  }
  return data ? toCafe(data) : undefined;
}

/**
 * Leest alle scores bij een café die met deze groepen gedeeld zijn (Story_021, BR-74 en BR-75).
 * Een rating in meer groepen is één rij en telt dus één keer.
 */
async function readScores(cafeId: string, groupIds: string[]): Promise<number[]> {
  if (groupIds.length === 0) return [];

  const rows = await readAllRows(async (afterId) => {
    const query = supabase
      .from('ratings')
      .select('id, score, rating_shares!inner(group_id)')
      .in('rating_shares.group_id', groupIds)
      .eq('cafe_id', cafeId)
      .order('id')
      .limit(MAX_ROWS);
    const { data, error } = await (afterId !== undefined ? query.gt('id', afterId) : query);
    if (error) {
      throw new AppError('errors.cafeLoad');
    }
    return data;
  });
  return rows.flatMap((row) => readOptionalNumber(row, 'score') ?? []);
}

/**
 * Haalt een café op met het gemiddelde en het aantal over alle ratings in je groepen, en het begin van de lijst (Story_021).
 * `getMyGroups` controleert de sessie. Anders lijkt een verlopen sessie op een café dat niet bestaat.
 * Geeft undefined als het café niet bestaat (AC4). Gooit een fout in de taal van de app als het laden mislukt.
 */
export async function getCafeDetail(cafeId: string, feedCount?: number): Promise<CafeDetail | undefined> {
  const [groups, cafe] = await Promise.all([getMyGroups(), readCafe(cafeId)]);
  if (cafe === undefined) return undefined;

  const groupIds = groups.map((group) => group.id);
  const [scores, feed] = await Promise.all([readScores(cafeId, groupIds), readFeedRatings({ groupIds, cafeId }, { count: feedCount })]);
  const signed = await getSignedPhotoUrls(getFeedPhotoPaths(feed.ratings));
  return {
    cafe,
    groups,
    averageScore: scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined,
    ratingCount: scores.length,
    feed: { ratings: addPhotoLinks(feed.ratings, signed), nextCursor: feed.nextCursor },
  };
}

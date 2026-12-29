import { AppError } from '../i18n/AppError';
import type { Liker, RatingLikes } from '../types/Like';
import { withTimeLimit } from '../utils/withTimeLimit';
import { getCurrentUserId } from './authService';
import { getSignedPhotoUrls } from './photoService';
import { MAX_ROWS, readAllRows } from './readAllRows';
import { readNestedRow, readOptionalString, readString } from './rowParsers';
import { supabase } from './supabaseClient';

/** Voor zoveel ratings vraagt de app de likes in één keer. */
export const LIKE_BATCH_SIZE = 20;

/** De database weigert een tweede like van dezelfde persoon. */
const ALREADY_LIKED = '23505';

/**
 * Leest de likes van een stuk van een feed, en zegt welke van jou zijn (Story_025, AC1).
 *
 * Dit is bewust een aparte vraag. Zitten de likes in de vraag naar ratings, dan valt de hele feed weg zolang
 * 009_likes.sql niet uitgevoerd is (BR-87). Elke gevraagde rating staat in het resultaat, ook met 0 likes.
 * Gooit een fout als de likes er niet zijn of niet laden. De store toont dan gewoon geen hartjes.
 */
export async function getLikes(ratingIds: string[]): Promise<Map<string, RatingLikes>> {
  const userId = await getCurrentUserId();
  const rows = await readAllRows(async (afterId) => {
    const query = supabase.from('rating_likes').select('id, rating_id, user_id').in('rating_id', ratingIds).order('id').limit(MAX_ROWS);
    const { data, error } = await (afterId !== undefined ? query.gt('id', afterId) : query);
    if (error) throw new AppError('errors.loadFailed');
    return data;
  });

  const likes = new Map<string, RatingLikes>(ratingIds.map((id) => [id, { count: 0, isMine: false }]));
  rows.forEach((row) => {
    const found = likes.get(readString(row, 'rating_id'));
    if (found === undefined) return;
    found.count += 1;
    if (readString(row, 'user_id') === userId) found.isMine = true;
  });
  return likes;
}

/**
 * Bewaart of verwijdert je like (Story_025, AC1 en AC3).
 * Antwoordt de server niet, dan stopt het na 15 seconden. Anders blijft het hartje vastzitten (review N76).
 * Stond de like er al, bijvoorbeeld via een ander toestel, dan is dat gelukt. Hetzelfde geldt als hij al weg was.
 */
export async function saveLike(ratingId: string, isLiked: boolean): Promise<void> {
  const errorCode = await withTimeLimit(async (signal) => {
    const userId = await getCurrentUserId();
    const table = supabase.from('rating_likes');
    const query = isLiked
      ? table.insert({ rating_id: ratingId, user_id: userId })
      : table.delete().eq('rating_id', ratingId).eq('user_id', userId);
    const { error } = await query.abortSignal(signal);
    return error?.code;
  }).catch(() => {
    throw new AppError('errors.likeSave');
  });
  if (errorCode !== undefined && errorCode !== ALREADY_LIKED) {
    throw new AppError('errors.likeSave');
  }
}

/** Haalt op wie een rating leuk vindt, de oudste like eerst (Story_025, AC4). Een naam die je niet mag lezen, ontbreekt (BR-86). */
export async function getLikers(ratingId: string): Promise<Liker[]> {
  // Zonder sessie lijkt het alsof niemand dit leuk vindt.
  await getCurrentUserId().catch(() => {
    throw new AppError('errors.likersLoad');
  });
  const rows = await readAllRows(async (afterId) => {
    const query = supabase
      .from('rating_likes')
      .select('id, user_id, created_at, profile:profiles(username, avatar_url)')
      .eq('rating_id', ratingId)
      .order('id')
      .limit(MAX_ROWS);
    const { data, error } = await (afterId !== undefined ? query.gt('id', afterId) : query);
    if (error) throw new AppError('errors.likersLoad');
    return data;
  });

  const likers = rows
    .sort((a, b) => readString(a, 'created_at').localeCompare(readString(b, 'created_at')))
    .map((row) => ({ userId: readString(row, 'user_id'), profile: readNestedRow(row, 'profile') ?? {} }));
  const avatarPath = (profile: Record<string, unknown>) => readOptionalString(profile, 'avatar_url');
  const signed = await getSignedPhotoUrls(likers.map(({ profile }) => avatarPath(profile)));
  return likers.map(({ userId, profile }) => ({
    userId,
    name: readOptionalString(profile, 'username'),
    avatarUri: signed.get(avatarPath(profile) ?? ''),
  }));
}

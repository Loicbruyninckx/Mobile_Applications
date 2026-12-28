import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { isOffline } from './networkService';
import { getSignedPhotoUrls, removeUnusedPhoto, uploadPhoto } from './photoService';
import { supabase } from './supabaseClient';
import {
  BEER_COLUMNS,
  CAFE_COLUMNS,
  RATING_COLUMNS,
  readNestedRow,
  readNestedRows,
  readOptionalString,
  readString,
  type Row,
  toBeer,
  toCafe,
  toContainsFilter,
  toLikePattern,
  toRating,
} from './rowParsers';
import type { Beer, NewBeer } from '../types/Beer';
import type { Cafe, NewCafe } from '../types/Cafe';
import type { FeedRating, MyRating, NewRatingInput, Rating } from '../types/Rating';

const SEARCH_LIMIT = 8;
const SEARCH_MIN_LENGTH = 2;
const UNIQUE_VIOLATION = '23505';

/** De rating is bewaard, maar het delen met de groepen is mislukt (Story_003). */
export class RatingShareError extends AppError {
  constructor() {
    super('errors.shareFailed');
    this.name = 'RatingShareError';
  }
}

type SaveTarget = 'beer' | 'cafe' | 'rating';

/** Kiest de melding als een bier, café of rating niet bewaard is. */
function saveError(error: PostgrestError, target: SaveTarget): AppError {
  return new AppError(error.code === '23514' ? `errors.${target}Invalid` : `errors.${target}Save`);
}

/** Een sterretje telt niet mee voor de lengte, want de API leest het als "eender wat". Anders geeft `**` alles terug. */
function isSearchable(text: string): boolean {
  return text.replace(/\*/g, '').trim().length >= SEARCH_MIN_LENGTH;
}

/** Vergelijkt zonder hoofdletters, zoals de unieke index in de database. */
function isSameText(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/**
 * Controleert voor het zoeken of er een sessie is. Zonder sessie geeft de database een lege lijst in plaats van een
 * fout, en dat lijkt op "niets gevonden" (Story_007, review N35).
 */
async function requireSearchSession(): Promise<void> {
  await getCurrentUserId().catch(() => {
    throw new AppError('errors.searchInternet');
  });
}

/** Zoekt bieren op naam of brouwerij, ook met leestekens zoals in "Duvel 6,66" (punt 15 van de volledige test). */
export async function searchBeers(term: string): Promise<Beer[]> {
  const text = term.trim();
  if (!isSearchable(text)) return [];
  await requireSearchSession();

  const { data, error } = await supabase
    .from('beers')
    .select(BEER_COLUMNS)
    .or(toContainsFilter(['name', 'brewery'], text))
    .order('name')
    .limit(SEARCH_LIMIT);
  if (error) {
    throw new AppError('errors.searchInternet');
  }
  return data.map(toBeer);
}

/** Zoekt cafés op naam of stad, ook met leestekens (punt 15 van de volledige test). */
export async function searchCafes(term: string): Promise<Cafe[]> {
  const text = term.trim();
  if (!isSearchable(text)) return [];
  await requireSearchSession();

  const { data, error } = await supabase
    .from('cafes')
    .select(CAFE_COLUMNS)
    .or(toContainsFilter(['name', 'city'], text))
    .order('name')
    .limit(SEARCH_LIMIT);
  if (error) {
    throw new AppError('errors.searchInternet');
  }
  return data.map(toCafe);
}

/** Bewaart een nieuw bier. Bestaat het al, dan komt het bestaande bier terug, ook met leestekens in de naam (punt 15 van de volledige test). */
export async function createBeer(beer: NewBeer): Promise<Beer> {
  const name = beer.name.trim();
  const brewery = beer.brewery?.trim() || undefined;

  const { data, error } = await supabase
    .from('beers')
    .insert({ name, brewery, style: beer.style?.trim() || undefined, abv: beer.abv })
    .select(BEER_COLUMNS)
    .single();

  if (!error) return toBeer(data);

  if (error.code === UNIQUE_VIOLATION) {
    const existing = await supabase.from('beers').select(BEER_COLUMNS).ilike('name', toLikePattern(name));
    const match = (existing.data ?? [])
      .map(toBeer)
      .find((b) => isSameText(b.name, name) && isSameText(b.brewery ?? '', brewery ?? ''));
    if (match !== undefined) return match;
  }
  throw saveError(error, 'beer');
}

/** Bewaart een nieuw café. Bestaat het al, dan komt het bestaande café terug, ook met leestekens in de naam (punt 15 van de volledige test). */
export async function createCafe(cafe: NewCafe): Promise<Cafe> {
  const name = cafe.name.trim();
  const city = cafe.city.trim();

  const { data, error } = await supabase
    .from('cafes')
    .insert({ name, city })
    .select(CAFE_COLUMNS)
    .single();

  if (!error) return toCafe(data);

  if (error.code === UNIQUE_VIOLATION) {
    const existing = await supabase.from('cafes').select(CAFE_COLUMNS).ilike('name', toLikePattern(name));
    const match = (existing.data ?? [])
      .map(toCafe)
      .find((c) => isSameText(c.name, name) && isSameText(c.city, city));
    if (match !== undefined) return match;
  }
  throw saveError(error, 'cafe');
}

/** Haalt de eigen ratings op, met een tijdelijke link naar elke foto (Story_003, AC1 en AC10). */
export async function getMyRatings(): Promise<MyRating[]> {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('ratings')
    .select(`${RATING_COLUMNS}, beer:beers(${BEER_COLUMNS}), cafe:cafes(${CAFE_COLUMNS})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    throw new AppError('errors.ratingsLoad');
  }

  const ratings = data.flatMap((row: Row) => {
    const beerRow = readNestedRow(row, 'beer');
    if (beerRow === undefined) return [];
    const cafeRow = readNestedRow(row, 'cafe');
    return [{ ...toRating(row), beer: toBeer(beerRow), cafe: cafeRow !== undefined ? toCafe(cafeRow) : undefined }];
  });
  const signed = await getSignedPhotoUrls(ratings.map((rating) => rating.photoUrl));
  return ratings.map((rating) => ({
    ...rating,
    imageUri: rating.photoUrl !== undefined ? signed.get(rating.photoUrl) : undefined,
  }));
}

const FEED_LIMIT = 50;

/** Haalt de recentste ratings van deze groepen op, met de naam en het pad van de profielfoto van de auteur (Story_016, AC1). */
export async function getGroupFeed(groupIds: string[]): Promise<FeedRating[]> {
  if (groupIds.length === 0) return [];

  const { data, error } = await supabase
    .from('ratings')
    .select(
      `${RATING_COLUMNS}, beer:beers(${BEER_COLUMNS}), cafe:cafes(${CAFE_COLUMNS}), author:profiles(username, avatar_url), rating_shares!inner(group_id)`,
    )
    .in('rating_shares.group_id', groupIds)
    .order('created_at', { ascending: false })
    .limit(FEED_LIMIT);
  if (error) {
    throw new AppError('errors.feedLoad');
  }

  return data.flatMap((row: Row) => {
    const beerRow = readNestedRow(row, 'beer');
    if (beerRow === undefined) return [];
    const cafeRow = readNestedRow(row, 'cafe');
    const authorRow = readNestedRow(row, 'author');
    return [
      {
        ...toRating(row),
        beer: toBeer(beerRow),
        cafe: cafeRow !== undefined ? toCafe(cafeRow) : undefined,
        authorName: authorRow !== undefined ? readString(authorRow, 'username') : undefined,
        authorAvatarPath: authorRow !== undefined ? readOptionalString(authorRow, 'avatar_url') : undefined,
        groupIds: readNestedRows(row, 'rating_shares').map((share) => readString(share, 'group_id')),
      },
    ];
  });
}

/** Zoekt of maakt het bier en het café en bewaart daarna de rating, met het pad van de foto (Story_003) en de locatie. Zonder foto gaat er geen locatie mee (Story_005, BR-14). */
async function saveRating(input: NewRatingInput, photoPath?: string): Promise<Rating> {
  const beer = input.beer.kind === 'existing' ? input.beer.beer : await createBeer(input.beer.beer);

  let cafeId: string | undefined;
  if (input.cafe !== undefined) {
    cafeId = input.cafe.kind === 'existing' ? input.cafe.cafe.id : (await createCafe(input.cafe.cafe)).id;
  }

  const review = input.review?.trim() || undefined;
  const location = photoPath !== undefined ? input.location : undefined;
  const { data, error } = await supabase
    .from('ratings')
    .insert({
      beer_id: beer.id,
      cafe_id: cafeId,
      score: input.score,
      review,
      photo_url: photoPath,
      latitude: location?.latitude,
      longitude: location?.longitude,
      location_label: location?.label,
    })
    .select(RATING_COLUMNS)
    .single();
  if (error) {
    throw saveError(error, 'rating');
  }
  return toRating(data);
}

/**
 * Voert de stappen van het posten uit, met of zonder foto (Story_003, architectuur hoofdstuk 5).
 * De foto gaat eerst. Mislukt de upload, dan wordt er niets bewaard (AC8).
 * Mislukt daarna het bier, het café of de rating, dan verdwijnt de foto weer (AC9).
 * Mislukt alleen het delen, dan blijven de rating en de foto bestaan en volgt een RatingShareError.
 */
async function postRating(input: NewRatingInput): Promise<Rating> {
  const photoPath = input.photoUri !== undefined ? await uploadPhoto(input.photoUri) : undefined;

  let rating: Rating;
  try {
    rating = await saveRating(input, photoPath);
  } catch (e) {
    if (photoPath !== undefined) await removeUnusedPhoto(photoPath);
    throw e;
  }

  if (input.groupIds.length > 0) {
    const shares = input.groupIds.map((groupId) => ({ rating_id: rating.id, group_id: groupId }));
    const { error: shareError } = await supabase.from('rating_shares').insert(shares);
    if (shareError) {
      throw new RatingShareError();
    }
  }

  return rating;
}

/**
 * Kiest de fout die de gebruiker ziet als het posten mislukt (Story_007, AC4).
 * Zonder internet is dat de offline melding. Twee fouten blijven altijd staan: de rating is wel bewaard maar
 * niet gedeeld, en de foto is onleesbaar. Die los je niet op door later opnieuw te posten.
 */
async function toPostError(error: unknown): Promise<unknown> {
  if (error instanceof RatingShareError) return error;
  if (error instanceof AppError && error.text.key === 'errors.photoOpen') return error;
  return (await isOffline()) ? new AppError('errors.offlinePost') : error;
}

/**
 * Post een rating (Story_003, Story_005 en Story_007).
 * De app probeert altijd, ook als de status offline is, want die kan verouderd zijn. Ze probeert nooit zelf opnieuw (Story_007, AC6).
 * Gooit een fout in de taal van de app als het mislukt.
 */
export async function addRating(input: NewRatingInput): Promise<Rating> {
  try {
    return await postRating(input);
  } catch (e) {
    throw await toPostError(e);
  }
}

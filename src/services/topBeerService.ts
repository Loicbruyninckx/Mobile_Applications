import { AppError } from '../i18n/AppError';
import { getMyGroups } from './groupService';
import { getSignedPhotoUrls } from './photoService';
import { addPhotoLinks, getFeedPhotoPaths, readRatingsSince } from './feedService';
import { BEER_COLUMNS, INVALID_ID, toBeer } from './rowParsers';
import { supabase } from './supabaseClient';
import type { Beer } from '../types/Beer';
import type { TopBeerDetail } from '../types/Home';
import { averageScore } from '../utils/averageScore';

/** Leest een bier. Undefined betekent dat het niet bestaat (Story_024, AC5). */
async function readBeer(beerId: string): Promise<Beer | undefined> {
  const { data, error } = await supabase.from('beers').select(BEER_COLUMNS).eq('id', beerId).maybeSingle();
  if (error?.code === INVALID_ID) return undefined;
  if (error) {
    throw new AppError('errors.topBeerLoad');
  }
  return data ? toBeer(data) : undefined;
}

/**
 * Haalt op wie een topper ratete, met precies de ratings waarmee Home hem berekende (Story_024, BR-81 en BR-82).
 * `getMyGroups` controleert de sessie. Anders lijkt een verlopen sessie op een bier dat niet bestaat.
 * Geeft undefined als het bier niet bestaat. Gooit een fout in de taal van de app als het laden mislukt.
 *
 * @param since Het begin van de periode, hetzelfde als op Home.
 */
export async function getTopBeerDetail(beerId: string, since: Date): Promise<TopBeerDetail | undefined> {
  const [groups, beer] = await Promise.all([getMyGroups(), readBeer(beerId)]);
  if (beer === undefined) return undefined;

  const ratings = await readRatingsSince(groups.map((group) => group.id), since, { beerId, errorKey: 'errors.topBeerLoad' });
  const signed = await getSignedPhotoUrls(getFeedPhotoPaths(ratings));
  return {
    beer,
    groups,
    averageScore: ratings.length > 0 ? averageScore(ratings) : undefined,
    ratings: addPhotoLinks(ratings, signed),
  };
}

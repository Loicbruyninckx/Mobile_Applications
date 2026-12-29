import { router } from 'expo-router';

export interface OpenRatingOptions {
  /** Toon meteen wie de rating leuk vindt (Story_025, AC4). */
  showLikers?: boolean;
}

/** Opent het detailscherm van een rating. Elke lijst met ratings gebruikt dit (Story_023, AC1). */
export function openRating(id: string, { showLikers = false }: OpenRatingOptions = {}) {
  router.navigate({ pathname: '/details/[id]', params: showLikers ? { id, likers: '1' } : { id } });
}

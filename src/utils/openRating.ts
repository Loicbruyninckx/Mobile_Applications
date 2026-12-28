import { router } from 'expo-router';

/** Opent het detailscherm van een rating. Elke lijst met ratings gebruikt dit (Story_023, AC1). */
export function openRating(id: string) {
  router.navigate({ pathname: '/details/[id]', params: { id } });
}

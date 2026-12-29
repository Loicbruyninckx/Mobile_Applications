import type { FeedPage } from '../types/Feed';

/**
 * Voegt een ververst begin samen met wat er al geladen was, zonder dubbels of gaten (Story_022, BR-77 en AC7).
 * Het nieuwe begin gaat voor. Daarna volgt wat in de oude lijst na de laatste rating van dat begin stond.
 * Staat die rating niet in de oude lijst, dan is er te veel veranderd en telt alleen het nieuwe begin.
 */
export function mergeRefreshed(current: FeedPage | undefined, fresh: FeedPage): FeedPage {
  const last = fresh.ratings.at(-1);
  if (current === undefined || fresh.nextCursor === undefined || last === undefined) return fresh;

  const index = current.ratings.findIndex((rating) => rating.id === last.id);
  const rest = index === -1 ? [] : current.ratings.slice(index + 1);
  if (rest.length === 0) return fresh;
  return { ratings: [...fresh.ratings, ...rest], nextCursor: current.nextCursor };
}

/** Zegt of twee feeds over dezelfde groepen gaan, los van de volgorde (review N69). */
export function hasSameGroups(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}

/** Zet het volgende stuk achteraan. Een rating die er al staat, komt er geen tweede keer bij (Story_022, BR-77). */
export function appendPage(current: FeedPage, next: FeedPage): FeedPage {
  const known = new Set(current.ratings.map((rating) => rating.id));
  return { ratings: [...current.ratings, ...next.ratings.filter((rating) => !known.has(rating.id))], nextCursor: next.nextCursor };
}

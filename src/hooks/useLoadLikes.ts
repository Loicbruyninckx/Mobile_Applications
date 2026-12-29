import { useEffect, useRef } from 'react';
import { useLikeStore } from '../state/useLikeStore';
import type { FeedRating } from '../types/Rating';

/**
 * Laadt de likes van ratings die nieuw op het scherm staan of net ververst zijn (Story_025, AC1).
 * Na "Meer laden" zijn dat alleen de nieuwe: de andere zijn nog dezelfde objecten.
 */
export function useLoadLikes(ratings: FeedRating[]): void {
  const load = useLikeStore((state) => state.load);
  const known = useRef(new Set<FeedRating>());

  useEffect(() => {
    const fresh = ratings.filter((rating) => !known.current.has(rating));
    known.current = new Set(ratings);
    if (fresh.length > 0) void load(fresh.map((rating) => rating.id));
  }, [ratings, load]);
}

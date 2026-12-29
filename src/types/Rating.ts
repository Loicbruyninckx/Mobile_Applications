import type { Beer, NewBeer } from './Beer';
import type { Cafe, NewCafe } from './Cafe';
import type { RatingLocation } from './Location';

export type Score = 1 | 2 | 3 | 4 | 5;

export interface Rating {
  id: string;
  userId: string;
  beerId: string;
  cafeId?: string;
  score: Score;
  review?: string;
  photoUrl?: string;
  /** Alleen bij een rating met foto (Story_005, BR-14). */
  location?: RatingLocation;
  createdAt: string;
}

export type BeerChoice = { kind: 'existing'; beer: Beer } | { kind: 'new'; beer: NewBeer };

export type CafeChoice = { kind: 'existing'; cafe: Cafe } | { kind: 'new'; cafe: NewCafe };

export interface NewRatingInput {
  beer: BeerChoice;
  cafe?: CafeChoice;
  score: Score;
  review?: string;
  /** Plaats van de gekozen foto op het toestel. Wordt pas bij het posten geüpload (Story_003). */
  photoUri?: string;
  /** Wordt alleen bewaard als er ook een foto is (Story_005, BR-14). */
  location?: RatingLocation;
  groupIds: string[];
}

export interface NewRating {
  beerId: string;
  cafeId?: string;
  score: Score;
  review?: string;
  photoUrl?: string;
}

export interface RatingWithDetails extends Rating {
  beer: Beer;
  cafe?: Cafe;
}

/** Een eigen rating met een tijdelijke link naar de foto, als die er is (Story_003). */
export interface MyRating extends RatingWithDetails {
  imageUri?: string;
}

export interface FeedRating extends RatingWithDetails {
  /** Ontbreekt als het profiel niet te lezen is. Het scherm toont dan "Onbekend". */
  authorName?: string;
  /** Het pad van de profielfoto van de auteur, geen URL (Story_016). */
  authorAvatarPath?: string;
  groupIds: string[];
}

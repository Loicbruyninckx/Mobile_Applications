import type { FeedRating } from './Rating';

/** Een rating in een feed, met tijdelijke links naar de foto's. */
export interface HomeFeedRating extends FeedRating {
  imageUri?: string;
  /** Een tijdelijke link naar de profielfoto van de auteur (Story_016). */
  authorAvatarUri?: string;
}

/** Waarvan de feed de ratings toont: gedeeld met minstens één van deze groepen (Story_022). */
export interface FeedSource {
  groupIds: string[];
  /** Alleen ratings bij dit café (Story_021, AC2). */
  cafeId?: string;
  /** Alleen ratings vanaf dit tijdstip (Story_029). */
  since?: Date;
}

/** De laatste rating van een stuk. `createdAt` is de ruwe tekst uit de database, want een `Date` verliest de microseconden (Story_022, BR-77). */
export interface FeedCursor {
  createdAt: string;
  id: string;
}

/** Een stuk van een feed. Zonder `nextCursor` is alles geladen (Story_022, AC3). */
export interface FeedPage {
  ratings: HomeFeedRating[];
  nextCursor?: FeedCursor;
}

export interface FeedPageOptions {
  /** Begin na deze rating. Zonder is het het eerste stuk. */
  after?: FeedCursor;
  /** Hoeveel ratings. Standaard `FEED_PAGE_SIZE`. */
  count?: number;
}

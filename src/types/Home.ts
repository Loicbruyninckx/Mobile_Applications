import type { Beer } from './Beer';
import type { Cafe } from './Cafe';
import type { Group, GroupWithMemberCount } from './Group';
import type { StoredPhoto } from './Photo';
import type { FeedCursor, HomeFeedRating } from './Feed';

export interface ActiveFriend {
  userId: string;
  username?: string;
  avatarUri?: string;
  cafeName?: string;
  ratedAt: string;
}

export interface WeekStats {
  ratingCount: number;
  newStyleCount: number;
  cafeCount: number;
}

export interface TopBeer {
  rank: number;
  beer: Beer;
  averageScore: number;
  ratingCount: number;
  imageUri?: string;
}

/** Een topper met de ratings waarmee hij berekend is (Story_024). */
export interface TopBeerDetail {
  beer: Beer;
  /** Je eigen groepen, waar de ratings uit komen. */
  groups: Group[];
  /** Ontbreekt zonder ratings. */
  averageScore?: number;
  /** Allemaal, de nieuwste eerst. */
  ratings: HomeFeedRating[];
}

export interface Hotspot {
  cafe: Cafe;
  averageScore: number;
  ratingCount: number;
  groupName: string;
  groupRatingCount: number;
}

export interface HomeData {
  /** De eigen profielfoto, of undefined als ze niet geladen kon worden (Story_016). */
  myAvatar?: StoredPhoto;
  groups: GroupWithMemberCount[];
  activeFriends: ActiveFriend[];
  week: WeekStats;
  /** Vanaf wanneer de toppers tellen. Het scherm van een topper gebruikt hetzelfde begin (Story_024, BR-81). */
  weekStart: string;
  topBeers: TopBeer[];
  hotspot?: Hotspot;
  /** Het begin van de feed: van alle groepen, in de gekozen periode (Story_022 en Story_029). */
  feed: HomeFeedRating[];
  /** Waar het volgende stuk begint. Ontbreekt als alles geladen is. */
  feedCursor?: FeedCursor;
}

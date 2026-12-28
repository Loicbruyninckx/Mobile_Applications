import type { Beer } from './Beer';
import type { Cafe } from './Cafe';
import type { GroupWithMemberCount } from './Group';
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

export interface Hotspot {
  cafe: Cafe;
  averageScore: number;
  ratingCount: number;
  groupId: string;
  groupName: string;
  groupRatingCount: number;
}

export interface HomeData {
  /** De eigen profielfoto, of undefined als ze niet geladen kon worden (Story_016). */
  myAvatar?: StoredPhoto;
  groups: GroupWithMemberCount[];
  activeFriends: ActiveFriend[];
  week: WeekStats;
  topBeers: TopBeer[];
  hotspot?: Hotspot;
  /** Het begin van de feed: van `feedGroupId`, of van alle groepen als die ontbreekt (Story_022, AC1). */
  feed: HomeFeedRating[];
  /** Waar het volgende stuk begint. Ontbreekt als alles geladen is. */
  feedCursor?: FeedCursor;
  feedGroupId?: string;
}

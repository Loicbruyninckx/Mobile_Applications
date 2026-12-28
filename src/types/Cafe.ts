import type { FeedPage } from './Feed';
import type { Group } from './Group';

export interface Cafe {
  id: string;
  name: string;
  city: string;
  createdBy?: string;
  createdAt: string;
}

/** Een café met wat je groepen er dronken (Story_021). */
export interface CafeDetail {
  cafe: Cafe;
  /** Je eigen groepen, waar de ratings uit komen. */
  groups: Group[];
  /** Over alle ratings in je groepen, niet alleen die van deze week. Ontbreekt zonder ratings (BR-75). */
  averageScore?: number;
  ratingCount: number;
  feed: FeedPage;
}

export interface NewCafe {
  name: string;
  city: string;
}

import type { FeedPage } from './Feed';
import type { GroupMemberWithProfile } from './GroupMember';
import type { StoredPhoto } from './Photo';

export interface Group {
  id: string;
  name: string;
  /** Het pad van de banner in de map van de maker, geen URL (Story_017, ADR006). */
  photoUrl?: string;
  inviteCode: string;
  createdBy: string;
  createdAt: string;
}

export interface NewGroup {
  name: string;
  photoUrl?: string;
}

export interface GroupWithMemberCount extends Group {
  memberCount: number;
}

/** Een groep in de lijst op Groepen, met een tijdelijke link naar de banner, als die er is (Story_017). */
export interface GroupListItem extends GroupWithMemberCount {
  bannerUri?: string;
}

/** Alles voor het groepsdetail, met de foto's van de leden en de banner (Story_016, Story_017). */
export interface GroupDetail {
  group: Group;
  banner: StoredPhoto;
  members: GroupMemberWithProfile[];
  /** Het begin van de feed, of waarom die niet laadde. De rest van de groep staat er dan wel (Story_022, AC2). */
  feed: { page: FeedPage } | { error: unknown };
}

export interface JoinGroupResult {
  groupId: string;
  groupName: string;
  alreadyMember: boolean;
}

export interface GroupMember {
  groupId: string;
  userId: string;
  joinedAt: string;
}

export interface GroupMemberWithProfile {
  userId: string;
  /** Ontbreekt als het profiel niet te lezen is. Het scherm toont dan "Onbekend". */
  username?: string;
  avatarUrl?: string;
  joinedAt: string;
}

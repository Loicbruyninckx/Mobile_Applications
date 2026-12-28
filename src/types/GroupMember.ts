export interface GroupMember {
  groupId: string;
  userId: string;
  joinedAt: string;
}

export interface GroupMemberWithProfile {
  userId: string;
  /** Ontbreekt als het profiel niet te lezen is. Het scherm toont dan "Onbekend". */
  username?: string;
  /** Het pad van de profielfoto, geen URL (Story_016). */
  avatarUrl?: string;
  /** Een tijdelijke link naar de profielfoto. Ontbreekt als er geen foto is of als je ze niet mag zien. */
  avatarUri?: string;
  joinedAt: string;
}

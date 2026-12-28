/** De likes van één rating, gezien door de ingelogde gebruiker (Story_025, BR-83). */
export interface RatingLikes {
  count: number;
  isMine: boolean;
}

/** Iemand die een rating leuk vindt. Zonder `name` zit hij niet in een van je groepen (Story_025, BR-86). */
export interface Liker {
  userId: string;
  name?: string;
  avatarUri?: string;
}

/** Het gemiddelde van de scores. Geef minstens één rating mee. */
export function averageScore(ratings: { score: number }[]): number {
  return ratings.reduce((sum, rating) => sum + rating.score, 0) / ratings.length;
}

/** De plek bij een rating met foto (Story_005, ADR003). Breedte- en lengtegraad horen altijd samen. */
export interface RatingLocation {
  latitude: number;
  longitude: number;
  /** De plaatsnaam, als die gevonden is (BR-17). */
  label?: string;
}

/** Resultaat van één keer de locatie ophalen (Story_005, AC2 en AC5). Niet lukken is geen fout: posten kan altijd. */
export type LocationResult =
  | { kind: 'found'; location: RatingLocation }
  | { kind: 'denied' }
  | { kind: 'unavailable' };

/** Wat het locatieblok in het formulier toont (Story_005, design hoofdstuk 3). */
export type LocationStatus = LocationResult | { kind: 'ask' } | { kind: 'loading' } | { kind: 'removed' };

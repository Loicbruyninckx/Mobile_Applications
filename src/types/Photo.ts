/** Resultaat van een foto kiezen of maken (Story_003, Story_004). Annuleren is geen fout. */
export type PhotoPickResult =
  | { kind: 'picked'; uri: string }
  | { kind: 'canceled' }
  | { kind: 'denied'; canAskAgain: boolean };

/** Een bewaarde foto (Story_016, Story_017). `path` zegt of er een foto is. `uri` ontbreekt als de link niet te maken is. */
export interface StoredPhoto {
  path?: string;
  uri?: string;
}

/** Uitleg na een geweigerde toestemming. Kan de app niet meer vragen, dan toont het scherm een knop naar de instellingen. */
export interface PhotoDenial {
  canAskAgain: boolean;
}

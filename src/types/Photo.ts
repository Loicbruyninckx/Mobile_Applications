/** Resultaat van een foto kiezen of maken (Story_003, Story_004). Annuleren is geen fout. */
export type PhotoPickResult =
  | { kind: 'picked'; uri: string }
  | { kind: 'canceled' }
  | { kind: 'denied'; message: string; canAskAgain: boolean };

/** Uitleg na een geweigerde toestemming. Kan de app niet meer vragen, dan toont het scherm een knop naar de instellingen. */
export interface PhotoDenial {
  message: string;
  canAskAgain: boolean;
}

/** Antwoord op de vraag om de camera te gebruiken (Story_006, AC8). */
export type CameraAccess = { kind: 'granted' } | { kind: 'denied'; canAskAgain: boolean };

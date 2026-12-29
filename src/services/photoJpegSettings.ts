/** Een foto wordt hoogstens zo breed. */
export const MAX_WIDTH = 1280;
export const JPEG_QUALITY = 0.7;

/**
 * Verkleint een foto en maakt er een nieuwe JPEG van, zonder gps-gegevens (Story_003, AC5).
 * Gelijk voor `photoJpeg.ts` en `photoJpeg.web.ts`. Gooit een fout als de foto niet te openen is.
 */
export type CreateJpeg = (uri: string) => Promise<ArrayBuffer>;

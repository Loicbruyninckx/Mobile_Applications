import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { JPEG_QUALITY, MAX_WIDTH, type CreateJpeg } from './photoJpegSettings';

/**
 * De versie voor Android en iOS. Op web kiest Metro `photoJpeg.web.ts`.
 * Importeer `expo-image-manipulator` alleen hier: in de webbundel botst het met `expo-network` (T4).
 */
export const createJpeg: CreateJpeg = async (uri) => {
  const context = ImageManipulator.manipulate(uri);
  // De echte breedte is pas na het laden bekend, want een foto kan gedraaid opgeslagen zijn.
  let image = await context.renderAsync();
  if (image.width > MAX_WIDTH) {
    image = await context.resize({ width: MAX_WIDTH }).renderAsync();
  }
  const file = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
  const response = await fetch(file.uri);
  return response.arrayBuffer();
};

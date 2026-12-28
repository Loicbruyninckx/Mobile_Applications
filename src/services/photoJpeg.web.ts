import { AppError } from '../i18n/AppError';
import { JPEG_QUALITY, MAX_WIDTH, type CreateJpeg } from './photoJpegSettings';

/**
 * De versie voor web, met een canvas. expo-image-manipulator 13 negeert op web `format` en `compress` en geeft
 * altijd een grote PNG. Het hoort ook niet in de webbundel: na het verkleinen botst het met `expo-network` (T4).
 */
export const createJpeg: CreateJpeg = async (uri) => {
  const response = await fetch(uri);
  const bitmap = await createImageBitmap(await response.blob());
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new AppError('errors.photoOpen'))), 'image/jpeg', JPEG_QUALITY);
  });
  return jpeg.arrayBuffer();
};

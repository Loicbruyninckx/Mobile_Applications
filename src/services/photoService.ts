import { Linking, Platform } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { getCurrentUserId } from './authService';
import { supabase } from './supabaseClient';
import type { PhotoPickResult } from '../types/Photo';

const BUCKET = 'photos';
const MAX_WIDTH = 1280;
const JPEG_QUALITY = 0.7;
const SIGNED_URL_SECONDS = 60 * 60;
/** Zoveel foto's per keer opvragen en verwijderen. Verwijderen kan met hoogstens 1000 tegelijk (ADR005). */
const DELETE_PAGE_SIZE = 100;

export const PHOTO_OPEN_ERROR = 'Deze foto kon niet geopend worden. Kies een andere foto.';
const PHOTO_UPLOAD_ERROR =
  'Je foto kon niet geüpload worden. Je rating is nog niet gepost. Controleer je internet en probeer opnieuw.';
/** Zegt niets over het account: na een poging zonder antwoord kan dat al weg zijn (Story_009, review N34). */
const PHOTOS_DELETE_ERROR =
  'Niet al je foto\'s konden verwijderd worden. Controleer je internet en probeer opnieuw.';
const CAMERA_DENIED = 'Geen toegang tot je camera. Kies een foto uit je galerij of post zonder foto.';

/** Op web bestaat de knop "Maak foto" niet (Story_004, AC5, BR-40). */
export const canTakePhoto = Platform.OS !== 'web';

/** Zet het resultaat van de camera of de galerij om. Annuleren is geen fout (Story_003 AC7, Story_004 AC4). */
function toPickResult(result: ImagePicker.ImagePickerResult): PhotoPickResult {
  return result.canceled ? { kind: 'canceled' } : { kind: 'picked', uri: result.assets[0].uri };
}

/**
 * Laat de gebruiker een foto kiezen (Story_003).
 * Vraagt geen toestemming: de fotokiezer van Android en de browser geven alleen de gekozen foto door (BR-11).
 */
export async function pickPhotoFromGallery(): Promise<PhotoPickResult> {
  try {
    return toPickResult(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] }));
  } catch {
    throw new Error(PHOTO_OPEN_ERROR);
  }
}

/** Vraagt toestemming voor de camera en laat de gebruiker een foto maken (Story_004, AC1 en AC3, BR-11). */
export async function takePhoto(): Promise<PhotoPickResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { kind: 'denied', message: CAMERA_DENIED, canAskAgain: permission.canAskAgain };
    }
    return toPickResult(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] }));
  } catch {
    throw new Error(PHOTO_OPEN_ERROR);
  }
}

/** Opent de instellingen van de app, om een geweigerde toestemming toch te geven (Story_004, AC3). */
export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    throw new Error('De instellingen konden niet geopend worden. Open ze zelf op je toestel.');
  }
}

/** Verkleint op Android tot 1280 px breed en bewaart als JPEG. Het nieuwe bestand bevat geen gps-gegevens (Story_003, AC5). */
async function createJpegOnNative(uri: string): Promise<ArrayBuffer> {
  const context = ImageManipulator.manipulate(uri);
  // De echte breedte is pas na het laden bekend, want een foto kan gedraaid opgeslagen zijn.
  let image = await context.renderAsync();
  if (image.width > MAX_WIDTH) {
    image = await context.resize({ width: MAX_WIDTH }).renderAsync();
  }
  const file = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
  const response = await fetch(file.uri);
  return response.arrayBuffer();
}

/**
 * Doet op web hetzelfde met een canvas (Story_003, AC5).
 * expo-image-manipulator 13 negeert op web `format` en `compress` en geeft altijd een grote PNG.
 */
async function createJpegOnWeb(uri: string): Promise<ArrayBuffer> {
  const response = await fetch(uri);
  const bitmap = await createImageBitmap(await response.blob());
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(PHOTO_OPEN_ERROR))), 'image/jpeg', JPEG_QUALITY);
  });
  return jpeg.arrayBuffer();
}

async function createJpeg(uri: string): Promise<ArrayBuffer> {
  try {
    return await (Platform.OS === 'web' ? createJpegOnWeb(uri) : createJpegOnNative(uri));
  } catch {
    throw new Error(PHOTO_OPEN_ERROR);
  }
}

/**
 * Verkleint een foto en zet ze in de eigen map van de gebruiker (Story_003, AC1, AC5 en AC8, BR-10).
 * Geeft het pad `<user-id>/<uuid>.jpg` terug, geen URL (ADR002). Gooit een Nederlandse fout als het niet lukt.
 */
export async function uploadPhoto(uri: string): Promise<string> {
  const userId = await getCurrentUserId();
  const jpeg = await createJpeg(uri);
  const path = `${userId}/${randomUUID()}.jpg`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, jpeg, { contentType: 'image/jpeg' });
  if (error) {
    throw new Error(PHOTO_UPLOAD_ERROR);
  }
  return path;
}

/**
 * Verwijdert een foto waarvan de rating niet bewaard is (Story_003, AC9).
 * Mislukt dat, dan blijft een losse foto achter die alleen de eigenaar kan lezen (AF-05). Dat is aanvaard.
 */
export async function removeUnusedPhoto(path: string): Promise<void> {
  await supabase.storage.from(BUCKET).remove([path]);
}

/**
 * Geeft de paden van de eerste foto's in de eigen map (Story_009).
 * Zonder geldige sessie geeft Supabase een lege lijst in plaats van een fout. Dan lijkt het alsof er geen foto's
 * meer zijn. Daarom moet er voor en na het opvragen iemand ingelogd zijn, en nog altijd dezelfde gebruiker.
 */
async function listMyPhotoPaths(userId: string): Promise<string[]> {
  const idBefore = await getCurrentUserId();
  const { data, error } = await supabase.storage.from(BUCKET).list(userId, { limit: DELETE_PAGE_SIZE });
  const idAfter = await getCurrentUserId();
  if (error || idBefore !== userId || idAfter !== userId) {
    throw new Error(PHOTOS_DELETE_ERROR);
  }
  return data.map((file) => `${userId}/${file.name}`);
}

/**
 * Verwijdert alle foto's van de ingelogde gebruiker, ook als het er meer dan 100 zijn (Story_009, AC4 en AC7).
 * Vraagt telkens opnieuw de eerste bladzijde op, want de lijst wordt korter. Stopt als de map leeg is.
 * Gooit een Nederlandse fout als iets mislukt, of als Supabase zonder fout niets verwijdert. Anders blijft de lus draaien.
 */
export async function deleteAllMyPhotos(): Promise<void> {
  try {
    const userId = await getCurrentUserId();
    let paths = await listMyPhotoPaths(userId);
    while (paths.length > 0) {
      const { data, error } = await supabase.storage.from(BUCKET).remove(paths);
      if (error || data.length === 0) {
        throw new Error(PHOTOS_DELETE_ERROR);
      }
      paths = await listMyPhotoPaths(userId);
    }
  } catch {
    throw new Error(PHOTOS_DELETE_ERROR);
  }
}

/**
 * Maakt links van 1 uur voor een lijst paden (Story_003, ADR002).
 * Een foto die niet bestaat of die je niet mag zien, ontbreekt in het resultaat. De rating toont dan geen foto (AC10).
 */
export async function getSignedPhotoUrls(paths: (string | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.flatMap((path) => (path !== undefined ? [path] : [])))];
  if (unique.length === 0) return new Map();

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(unique, SIGNED_URL_SECONDS);
  if (error) return new Map();

  const urls = new Map<string, string>();
  for (const item of data) {
    if (typeof item.path === 'string' && typeof item.signedUrl === 'string' && !item.error) {
      urls.set(item.path, item.signedUrl);
    }
  }
  return urls;
}

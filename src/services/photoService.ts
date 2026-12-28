import { Linking, Platform } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import type { PostgrestError } from '@supabase/supabase-js';
import type { TranslationKey } from '../i18n';
import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { getPhotoChangeClient, getPhotoUserId, type PhotoClient } from './photoChangeClient';
import { supabase } from './supabaseClient';
import type { PhotoPickResult, StoredPhoto } from '../types/Photo';

const BUCKET = 'photos';
const MAX_WIDTH = 1280;
const JPEG_QUALITY = 0.7;
const SIGNED_URL_SECONDS = 60 * 60;
/** Zoveel foto's per keer opvragen en verwijderen. Verwijderen kan met hoogstens 1000 tegelijk (ADR005). */
const DELETE_PAGE_SIZE = 100;

/** `ratingService` herkent een onleesbare foto aan deze sleutel. */
const PHOTO_OPEN_ERROR = 'errors.photoOpen';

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
    throw new AppError(PHOTO_OPEN_ERROR);
  }
}

/** Vraagt toestemming voor de camera en laat de gebruiker een foto maken (Story_004, AC1 en AC3, BR-11). */
export async function takePhoto(): Promise<PhotoPickResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { kind: 'denied', canAskAgain: permission.canAskAgain };
    }
    return toPickResult(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] }));
  } catch {
    throw new AppError(PHOTO_OPEN_ERROR);
  }
}

/** Opent de instellingen van de app, om een geweigerde toestemming toch te geven (Story_004, AC3). */
export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    throw new AppError('errors.settingsOpen');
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
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new AppError(PHOTO_OPEN_ERROR))), 'image/jpeg', JPEG_QUALITY);
  });
  return jpeg.arrayBuffer();
}

async function createJpeg(uri: string): Promise<ArrayBuffer> {
  try {
    return await (Platform.OS === 'web' ? createJpegOnWeb(uri) : createJpegOnNative(uri));
  } catch {
    throw new AppError(PHOTO_OPEN_ERROR);
  }
}

/** Verkleint een foto en verstuurt ze naar de map van deze gebruiker. Een geweigerde of afgebroken upload staat in `error`. */
async function sendPhoto(client: PhotoClient, userId: string, uri: string) {
  const jpeg = await createJpeg(uri);
  const path = `${userId}/${randomUUID()}.jpg`;
  const { error } = await client.storage.from(BUCKET).upload(path, jpeg, { contentType: 'image/jpeg' });
  return { path, error };
}

/**
 * Verkleint een foto en zet ze in de eigen map van de gebruiker (Story_003, AC1, AC5 en AC8, BR-10).
 * Geeft het pad `<user-id>/<uuid>.jpg` terug, geen URL (ADR002). Gooit een fout in de taal van de app als het niet lukt.
 */
export async function uploadPhoto(uri: string): Promise<string> {
  const { path, error } = await sendPhoto(supabase, await getCurrentUserId(), uri);
  if (error) {
    throw new AppError('errors.photoUpload');
  }
  return path;
}

/**
 * Doet hetzelfde voor een profielfoto of banner, met een tijdslimiet (review N63).
 * Zonder antwoord van de server kan een afgebroken upload toch aangekomen zijn. Daarom wist de app dan ook dat pad.
 */
async function uploadStoredPhoto(uri: string): Promise<string> {
  const { path, error } = await sendPhoto(getPhotoChangeClient(), await getPhotoUserId(), uri);
  if (error) {
    if (error.status === undefined) await removeUnusedPhoto(path, getPhotoChangeClient());
    throw new AppError('errors.photoUpload');
  }
  return path;
}

/**
 * Verwijdert een foto die nergens meer bij hoort: de rating is niet bewaard (Story_003, AC9), of een nieuwe
 * profielfoto of banner kwam in de plaats (Story_016 AC2, Story_017).
 * Mislukt dat, dan blijft een losse foto achter die alleen de eigenaar kan lezen (AF-05). Dat is aanvaard, dus er volgt geen fout.
 */
export async function removeUnusedPhoto(path: string, client: PhotoClient = supabase): Promise<void> {
  try {
    await client.storage.from(BUCKET).remove([path]);
  } catch {
    // Het bestand blijft staan tot de gebruiker zijn account verwijdert.
  }
}

/**
 * De plaats in de database waar het pad van één foto staat: een profielfoto of een banner (Story_016, Story_017).
 * Beide functies gebruiken `getPhotoChangeClient` en gooien een fout als het resultaat niet zeker is. `savePath` ook als er geen rij gewijzigd is,
 * want de database weigert zonder fout (ADR006). Maak die fout met `toSaveError`.
 */
export interface PhotoSlot {
  readPath: () => Promise<string | undefined>;
  /** Een lege tekst betekent: geen foto. */
  savePath: (path: string) => Promise<void>;
}

/** De database antwoordde en weigerde de wijziging. Het nieuwe pad staat er dan zeker niet, ook niet later (ADR006, review N67). */
class PhotoRefusedError extends AppError {}

/**
 * Maakt de fout voor `savePath` (ADR006, review N67). Alleen een 4xx met een code komt zeker van de database.
 * Geen antwoord, een 5xx of een antwoord van een tussenliggende server zegt niet of de wijziging nog doorgaat.
 */
export function toSaveError(key: TranslationKey, error: PostgrestError, status: number): AppError {
  const isRefused = status >= 400 && status < 500 && Boolean(error.code);
  return isRefused ? new PhotoRefusedError(key) : new AppError(key);
}

/** De laatste wijziging van een bewaarde foto. De volgende wacht hierop. */
let lastPhotoChange: Promise<unknown> = Promise.resolve();

/**
 * Voert wijzigingen van foto's na elkaar uit (Story_016, AC6).
 * Zo blijft er geen bestand achter als iemand teruggaat tijdens het bewaren en meteen een tweede foto kiest, of zijn
 * account verwijdert terwijl er nog een banner vertrekt. Elke aanvraag in de wachtrij heeft een limiet, dus ze komt altijd vrij (review N63).
 */
function afterOtherPhotoChanges<T>(change: () => Promise<T>): Promise<T> {
  const result = lastPhotoChange.then(change);
  lastPhotoChange = result.catch(() => undefined);
  return result;
}

/** Een onleesbare foto en een geweigerde wijziging houden hun eigen melding. Elke andere fout krijgt de melding van het scherm (Story_016 AC4, Story_017 AC3). */
function toPhotoError(error: unknown, fallback: TranslationKey): AppError {
  const keepsOwnText = error instanceof AppError && (error.text.key === PHOTO_OPEN_ERROR || error.text.key === 'errors.bannerDenied');
  return keepsOwnText ? error : new AppError(fallback);
}

/** Zegt na een fout bij het bewaren of het pad er toch staat. Is dat niet te lezen, dan telt het als niet bewaard (ADR006). */
async function isPathSaved(slot: PhotoSlot, path: string | undefined): Promise<boolean> {
  try {
    return (await slot.readPath()) === path;
  } catch {
    return false;
  }
}

/**
 * Bewaart het pad van een foto die al geüpload is, en geeft het vorige pad terug (ADR006).
 * Weigert de database, dan gaat de upload weg. Kwam er geen duidelijk antwoord, dan leest de app het pad opnieuw: staat
 * de nieuwe foto er, dan is het gelukt. Anders volgt een fout en blijft de upload staan, want de database kan de wijziging
 * nog later verwerken. Een los bestand is beter dan een kapotte foto (review N67).
 */
async function savePhotoPath(slot: PhotoSlot, newPath: string): Promise<string | undefined> {
  let oldPath: string | undefined;
  try {
    oldPath = await slot.readPath();
  } catch (e) {
    await removeUnusedPhoto(newPath, getPhotoChangeClient());
    throw e;
  }

  try {
    await slot.savePath(newPath);
  } catch (e) {
    if (e instanceof PhotoRefusedError) {
      await removeUnusedPhoto(newPath, getPhotoChangeClient());
      throw e;
    }
    if (!(await isPathSaved(slot, newPath))) throw e;
  }
  return oldPath;
}

/**
 * Zet een nieuwe foto in de plaats van de vorige en geeft het nieuwe pad terug (Story_016 AC1, AC2 en AC4, Story_017 AC8).
 * De volgorde ligt vast: uploaden, bewaren, en pas daarna het oude bestand verwijderen (BR-63, BR-68).
 * Gooit een fout met de tekst van `errorKey` als het mislukt. De oude foto blijft dan staan.
 */
export function replaceStoredPhoto(slot: PhotoSlot, uri: string, errorKey: TranslationKey): Promise<string> {
  return afterOtherPhotoChanges(async () => {
    try {
      const newPath = await uploadStoredPhoto(uri);
      const oldPath = await savePhotoPath(slot, newPath);
      if (oldPath !== undefined && oldPath !== newPath) await removeUnusedPhoto(oldPath, getPhotoChangeClient());
      return newPath;
    } catch (e) {
      throw toPhotoError(e, errorKey);
    }
  });
}

/**
 * Verwijdert een bewaarde foto: eerst het pad leegmaken, dan het bestand (Story_016 AC3, Story_017 AC8, ADR006).
 * Gooit een fout met de tekst van `errorKey` als het leegmaken mislukt. De foto blijft dan staan.
 */
export function removeStoredPhoto(slot: PhotoSlot, errorKey: TranslationKey): Promise<void> {
  return afterOtherPhotoChanges(async () => {
    try {
      const oldPath = await slot.readPath();
      try {
        await slot.savePath('');
      } catch (e) {
        if (!(await isPathSaved(slot, undefined))) throw e;
      }
      if (oldPath !== undefined) await removeUnusedPhoto(oldPath, getPhotoChangeClient());
    } catch (e) {
      throw toPhotoError(e, errorKey);
    }
  });
}

/**
 * Geeft de paden van de eerste foto's in de eigen map (Story_009).
 * Zonder geldige sessie geeft Supabase een lege lijst in plaats van een fout. Dan lijkt het alsof er geen foto's
 * meer zijn. Daarom moet er voor en na het opvragen iemand ingelogd zijn, en nog altijd dezelfde gebruiker.
 */
async function listMyPhotoPaths(userId: string): Promise<string[]> {
  const idBefore = await getPhotoUserId();
  const { data, error } = await getPhotoChangeClient().storage.from(BUCKET).list(userId, { limit: DELETE_PAGE_SIZE });
  const idAfter = await getPhotoUserId();
  if (error || idBefore !== userId || idAfter !== userId) {
    throw new AppError('errors.photosDelete');
  }
  return data.map((file) => `${userId}/${file.name}`);
}

/**
 * Verwijdert alle foto's van de ingelogde gebruiker, ook als het er meer dan 100 zijn (Story_009, AC4 en AC7).
 * Vraagt telkens opnieuw de eerste bladzijde op, want de lijst wordt korter. Stopt als de map leeg is.
 * Wacht eerst tot een foto die nog bewaard wordt klaar is, anders komt die er na het opruimen bij (Story_017).
 * Gooit een fout in de taal van de app als iets mislukt, of als Supabase zonder fout niets verwijdert. Anders blijft de lus draaien.
 */
export async function deleteAllMyPhotos(): Promise<void> {
  await afterOtherPhotoChanges(deletePhotosInMyFolder);
}

/** Leegt de eigen map. Alleen via `deleteAllMyPhotos` te gebruiken. */
async function deletePhotosInMyFolder(): Promise<void> {
  try {
    const userId = await getPhotoUserId();
    let paths = await listMyPhotoPaths(userId);
    while (paths.length > 0) {
      const { data, error } = await getPhotoChangeClient().storage.from(BUCKET).remove(paths);
      if (error || data.length === 0) {
        throw new AppError('errors.photosDelete');
      }
      paths = await listMyPhotoPaths(userId);
    }
  } catch {
    throw new AppError('errors.photosDelete');
  }
}

/**
 * Maakt links van 1 uur voor een lijst paden (Story_003, ADR002).
 * Een foto die niet bestaat of die je niet mag zien, ontbreekt in het resultaat. De rating toont dan geen foto (AC10).
 */
export async function getSignedPhotoUrls(paths: (string | undefined)[], client: PhotoClient = supabase): Promise<Map<string, string>> {
  const unique = [...new Set(paths.flatMap((path) => (path !== undefined ? [path] : [])))];
  if (unique.length === 0) return new Map();

  const { data, error } = await client.storage.from(BUCKET).createSignedUrls(unique, SIGNED_URL_SECONDS);
  if (error) return new Map();

  const urls = new Map<string, string>();
  for (const item of data) {
    if (typeof item.path === 'string' && typeof item.signedUrl === 'string' && !item.error) {
      urls.set(item.path, item.signedUrl);
    }
  }
  return urls;
}

/**
 * Maakt de link van één bewaarde foto (Story_016 AC1, Story_017 AC1).
 * Geef net na het bewaren `getPhotoChangeClient()` mee: het scherm is dan nog bezig en mag niet blijven hangen (review N63).
 */
export async function toStoredPhoto(path: string | undefined, client: PhotoClient = supabase): Promise<StoredPhoto> {
  if (path === undefined) return {};
  return { path, uri: (await getSignedPhotoUrls([path], client)).get(path) };
}

import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { getPhotoChangeClient, getPhotoUserId, type PhotoClient } from './photoChangeClient';
import { removeStoredPhoto, replaceStoredPhoto, toSaveError, toStoredPhoto, type PhotoSlot } from './photoService';
import { readOptionalString } from './rowParsers';
import { supabase } from './supabaseClient';
import type { StoredPhoto } from '../types/Photo';

/** Leest het pad van de profielfoto van een gebruiker. Leeg en `null` betekenen allebei: geen foto (Story_016, ADR006). */
export async function readAvatarPath(userId: string, client: PhotoClient = supabase): Promise<string | undefined> {
  const { data, error } = await client.from('profiles').select('avatar_url').eq('id', userId).single();
  if (error) {
    throw new AppError('errors.loadFailed');
  }
  return readOptionalString(data, 'avatar_url');
}

/** De plaats van de eigen profielfoto: `profiles.avatar_url`. Ligt vast op één gebruiker, ook als er intussen iemand anders inlogt. */
function avatarSlot(userId: string): PhotoSlot {
  return {
    readPath: () => readAvatarPath(userId, getPhotoChangeClient()),
    savePath: async (path) => {
      // Met single() is het ook een fout als er geen rij gewijzigd is.
      const { error, status } = await getPhotoChangeClient().from('profiles').update({ avatar_url: path }).eq('id', userId).select('id').single();
      if (error) {
        throw toSaveError('errors.profilePhotoSave', error, status);
      }
    },
  };
}

/** Haalt de eigen profielfoto op, met een tijdelijke link (Story_016, AC1). Gooit een fout als het pad niet te lezen is. */
export async function getMyAvatar(): Promise<StoredPhoto> {
  return toStoredPhoto(await readAvatarPath(await getCurrentUserId()));
}

/**
 * Bewaart een nieuwe profielfoto en ruimt daarna de vorige op (Story_016, AC1, AC2 en AC4).
 * Gooit een fout in de taal van de app als het mislukt. De vorige foto blijft dan staan.
 */
export async function saveMyAvatar(uri: string): Promise<StoredPhoto> {
  const slot = avatarSlot(await getPhotoUserId());
  return toStoredPhoto(await replaceStoredPhoto(slot, uri, 'errors.profilePhotoSave'), getPhotoChangeClient());
}

/** Verwijdert de eigen profielfoto (Story_016, AC3). Gooit een fout in de taal van de app als het mislukt. */
export async function removeMyAvatar(): Promise<void> {
  await removeStoredPhoto(avatarSlot(await getPhotoUserId()), 'errors.profilePhotoRemove');
}

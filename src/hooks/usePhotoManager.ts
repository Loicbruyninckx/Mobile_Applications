import { useRef, useState } from 'react';
import type { Message, TranslationKey } from '../i18n';
import { toMessage } from '../i18n/AppError';
import { openAppSettings, pickPhotoFromGallery, takePhoto } from '../services/photoService';
import type { PhotoDenial, PhotoPickResult } from '../types/Photo';

/** De knop die bezig is. Zolang ze bezig is, doen de andere knoppen niets (Story_016, AC6). */
export type PhotoAction = 'camera' | 'gallery' | 'remove';

export interface PhotoManagerState {
  isOpen: boolean;
  busy?: PhotoAction;
  denial?: PhotoDenial;
  error?: Message;
  open: () => void;
  close: () => void;
  takePhoto: () => void;
  pickPhoto: () => void;
  removePhoto: () => void;
  openSettings: () => void;
}

interface PhotoManagerOptions {
  /** Bewaart de gekozen foto. Een fout houdt de kaart open. */
  onSave: (uri: string) => Promise<void>;
  onRemove: () => Promise<void>;
  /** De melding als er iets onverwachts misgaat. */
  saveError: TranslationKey;
  removeError: TranslationKey;
}

/**
 * Regelt het kiezen, bewaren en verwijderen van één bewaarde foto (Story_016 AC1, AC3 tot AC6, Story_017 AC8).
 * Gelijk voor de profielfoto en de banner: het scherm geeft alleen mee hoe er bewaard en verwijderd wordt.
 * Een gekozen foto wordt meteen bewaard (design, K14). Annuleren verandert niets en is geen fout.
 */
export function usePhotoManager({ onSave, onRemove, saveError, removeError }: PhotoManagerOptions): PhotoManagerState {
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState<PhotoAction | undefined>();
  const [denial, setDenial] = useState<PhotoDenial | undefined>();
  const [error, setError] = useState<Message | undefined>();
  /** Hetzelfde als `busy`, maar meteen te lezen. Zo doet een snelle tweede tik niets. */
  const isBusy = useRef(false);
  /** Alleen de laatste tik telt. Een galerij die nog openstond, mag daarna geen foto meer bewaren. */
  const lastTap = useRef(0);

  /** Begint een nieuwe tik en wist de vorige melding. Geeft undefined zolang er iets bewaard of verwijderd wordt. */
  const startTap = (): number | undefined => {
    if (isBusy.current) return undefined;
    setDenial(undefined);
    setError(undefined);
    lastTap.current += 1;
    return lastTap.current;
  };

  /** Voert het bewaren of verwijderen uit. Lukt het, dan sluit de kaart. Anders blijft ze open met een melding (AC4). */
  const run = async (action: PhotoAction, work: () => Promise<void>, fallback: TranslationKey) => {
    isBusy.current = true;
    setBusy(action);
    try {
      await work();
      setIsOpen(false);
    } catch (e) {
      setError(toMessage(e, fallback));
    } finally {
      isBusy.current = false;
      setBusy(undefined);
    }
  };

  /** Laat een foto kiezen of maken. Pas als er een foto is, is de app "bezig": een browser meldt annuleren niet altijd (AC5). */
  const choose = async (action: PhotoAction, pick: () => Promise<PhotoPickResult>) => {
    const tap = startTap();
    if (tap === undefined) return;
    try {
      const result = await pick();
      if (tap !== lastTap.current) return;
      if (result.kind === 'denied') setDenial({ canAskAgain: result.canAskAgain });
      if (result.kind === 'picked') await run(action, () => onSave(result.uri), saveError);
    } catch (e) {
      if (tap === lastTap.current) setError(toMessage(e, 'errors.photoOpen'));
    }
  };

  const toggle = (open: boolean) => {
    if (startTap() !== undefined) setIsOpen(open);
  };

  const removePhoto = () => {
    if (startTap() !== undefined) void run('remove', onRemove, removeError);
  };

  /** Een mislukte poging om de instellingen te openen, laat de uitleg over de camera staan. */
  const openSettings = () => {
    openAppSettings().catch((e: unknown) => setError(toMessage(e, 'errors.settingsOpen')));
  };

  return {
    isOpen,
    busy,
    denial,
    error,
    open: () => toggle(true),
    close: () => toggle(false),
    takePhoto: () => void choose('camera', takePhoto),
    pickPhoto: () => void choose('gallery', pickPhotoFromGallery),
    removePhoto,
    openSettings,
  };
}

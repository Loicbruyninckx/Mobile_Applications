import { useCallback, useRef, useState } from 'react';
import type { Message, TranslationKey } from '../i18n';
import { toMessage } from '../i18n/AppError';
import { useLoadOnFocus } from './useLoadOnFocus';

interface DetailState<T> {
  detail?: T;
  /** Er bestaat niets met dit id, of je mag het niet zien. */
  isMissing: boolean;
  error?: Message;
  retry: () => void;
}

/**
 * Laadt één ding voor een detailscherm, telkens als het scherm in beeld komt (Story_023 en Story_024).
 * Een laat antwoord van een vorige poging telt niet. Mislukt het laden, dan blijft staan wat er stond.
 *
 * @param loadDetail Geeft undefined als het niet bestaat. Moet stabiel zijn (`useCallback`).
 */
export function useDetail<T>(loadDetail: () => Promise<T | undefined>, errorKey: TranslationKey): DetailState<T> {
  const [detail, setDetail] = useState<T | undefined>();
  const [isMissing, setIsMissing] = useState(false);
  const [error, setError] = useState<Message | undefined>();
  const requestId = useRef(0);

  const load = useCallback(() => {
    const request = ++requestId.current;
    setError(undefined);
    loadDetail()
      .then((loaded) => {
        if (request !== requestId.current) return;
        setIsMissing(loaded === undefined);
        setDetail(() => loaded);
      })
      .catch((e: unknown) => {
        if (request === requestId.current) setError(toMessage(e, errorKey));
      });
  }, [loadDetail, errorKey]);

  useLoadOnFocus(load);

  return { detail, isMissing, error, retry: load };
}

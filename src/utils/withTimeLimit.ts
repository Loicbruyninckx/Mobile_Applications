import { AppError } from '../i18n/AppError';

/** Zoveel tijd krijgt een kleine wijziging, ook op een traag netwerk. */
export const TIME_LIMIT_MS = 15_000;

/**
 * Doet iets op het netwerk en stopt na de limiet met een fout (review N76). React Native heeft op Android zelf geen limiet.
 * Geef `signal` door aan de aanvraag: ze wordt dan echt afgebroken, en een aanvraag die nog moest beginnen vertrekt niet meer.
 */
export function withTimeLimit<T>(work: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new AppError('errors.generalInternet'));
    }, TIME_LIMIT_MS);
    work(controller.signal).then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

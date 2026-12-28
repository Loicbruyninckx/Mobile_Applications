import { createClient } from '@supabase/supabase-js';
import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { supabase, supabaseConfig } from './supabaseClient';

/** Zoveel tijd krijgt een foto om te vertrekken, ook op een traag netwerk. */
export const UPLOAD_LIMIT_MS = 60_000;
/** Zoveel tijd krijgt elke andere aanvraag van een fotowijziging. */
export const REQUEST_LIMIT_MS = 30_000;

/** De Supabase-client, gewoon of met tijdslimiet. */
export type PhotoClient = typeof supabase;

/**
 * Doet een aanvraag en breekt ze echt af na de limiet (review N63). React Native heeft op Android zelf geen limiet.
 * De klok loopt door na het antwoord, want in de browser kan ook het lezen ervan blijven hangen. Is alles al
 * binnen, dan doet afbreken niets meer. `AbortSignal.timeout` bestaat niet in React Native.
 */
const fetchWithLimit: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const limit = init?.body instanceof ArrayBuffer ? UPLOAD_LIMIT_MS : REQUEST_LIMIT_MS;
  const timer = setTimeout(() => controller.abort(), limit);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
};

/**
 * Wacht hoogstens de limiet op iets dat niet af te breken is: de sessie, die Supabase soms eerst vernieuwt.
 * Alleen bruikbaar voor lezen. Er vertrekt daarna niets meer, want de wijziging stopt met een fout.
 */
function waitWithLimit<T>(work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new AppError('errors.generalInternet')), REQUEST_LIMIT_MS);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Zoals `getCurrentUserId`, maar blijft nooit hangen (review N63). */
export function getPhotoUserId(): Promise<string> {
  return waitWithLimit(getCurrentUserId());
}

async function readAccessToken(): Promise<string> {
  const { data } = await waitWithLimit(supabase.auth.getSession());
  return data.session?.access_token ?? '';
}

let client: PhotoClient | undefined;

/**
 * De client voor het wijzigen van een foto en het leegmaken van de fotomap (Story_016, Story_017, review N63).
 * Gebruikt de login van de gewone client, maar elke aanvraag heeft een limiet. Zo komt de wachtrij altijd vrij.
 * Laden en het posten van een rating gebruiken de gewone client. Een limiet per aanvraag kan niet bij `remove()` van Supabase.
 * Ontstaat pas bij de eerste wijziging. Zonder `retry`, want de server kan anders zelf een lange wachttijd opleggen.
 */
export function getPhotoChangeClient(): PhotoClient {
  client ??= createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    accessToken: readAccessToken,
    global: { fetch: fetchWithLimit },
    db: { retry: false },
  });
  return client;
}

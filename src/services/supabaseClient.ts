import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { secureSessionStorage } from './secureSessionStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (supabaseUrl === undefined || supabaseAnonKey === undefined) {
  throw new Error(
    'Supabase-config ontbreekt: vul EXPO_PUBLIC_SUPABASE_URL en EXPO_PUBLIC_SUPABASE_ANON_KEY in .env in en herstart Expo.',
  );
}

/** Het adres en de openbare sleutel van Supabase, ook voor `photoChangeClient` (review N63). */
export const supabaseConfig = { url: supabaseUrl, anonKey: supabaseAnonKey };

const isNative = Platform.OS !== 'web';

/** De naam waaronder de sessie bewaard wordt. Dit is de standaardnaam van Supabase, zodat bestaande logins blijven werken. */
const SESSION_KEY = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`;

/**
 * De gedeelde Supabase-client.
 * Op native staat de sessie in SecureStore en is er geen URL om een sessie uit te lezen (Story_001, ADR001).
 * Op web blijven de standaardinstellingen van Supabase gelden, met localStorage (BR-03).
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storageKey: SESSION_KEY,
    persistSession: true,
    autoRefreshToken: true,
    ...(isNative ? { storage: secureSessionStorage, detectSessionInUrl: false } : {}),
  },
});

/**
 * Wist de bewaarde sessie rechtstreeks van het toestel, zonder Supabase (Story_009, BR-02).
 * Op native uit SecureStore, op web uit localStorage. Gooit een fout als het toestel dat weigert.
 */
export async function removeStoredSession(): Promise<void> {
  if (isNative) {
    await secureSessionStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

// Native kent geen zichtbare of verborgen tab. Daarom vernieuwt Supabase het token alleen als de app open is (Story_001).
if (isNative) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

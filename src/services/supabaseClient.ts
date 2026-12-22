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

const isNative = Platform.OS !== 'web';

/**
 * De gedeelde Supabase-client.
 * Op native staat de sessie in SecureStore en is er geen URL om een sessie uit te lezen (Story_001, ADR001).
 * Op web blijven de standaardinstellingen van Supabase gelden, met localStorage (BR-03).
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    ...(isNative ? { storage: secureSessionStorage, detectSessionInUrl: false } : {}),
  },
});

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

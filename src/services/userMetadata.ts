import { AppError } from '../i18n/AppError';
import { withTimeLimit } from '../utils/withTimeLimit';
import { readNestedRow, type Row } from './rowParsers';
import { supabaseConfig } from './supabaseClient';

/**
 * Vraagt of wijzigt het account bij Supabase Auth, zonder de sessie op het toestel aan te raken (review N75).
 *
 * Gebruik hiervoor nooit `supabase.auth.updateUser` of `getUser`. Die schrijven of wissen de sessie na het antwoord,
 * ook als er intussen iemand anders ingelogd is. Die werkt dan verder met de login van de vorige, of vliegt eruit.
 */
async function requestUser(accessToken: string, change?: { data: Row }): Promise<Row> {
  return withTimeLimit(async (signal) => {
    const response = await fetch(`${supabaseConfig.url}/auth/v1/user`, {
      method: change !== undefined ? 'PUT' : 'GET',
      headers: { apikey: supabaseConfig.anonKey, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      ...(change !== undefined ? { body: JSON.stringify(change) } : {}),
      signal,
    });
    if (!response.ok) throw new AppError('errors.generalInternet');
    const user: unknown = await response.json();
    return readNestedRow({ user }, 'user') ?? {};
  });
}

/** Leest de metadata van het account, vers van de server. */
export async function readUserMetadata(accessToken: string): Promise<Row> {
  return readNestedRow(await requestUser(accessToken), 'user_metadata') ?? {};
}

/** Bewaart alleen deze gegevens. Supabase voegt samen, dus de rest van de metadata blijft staan. */
export async function saveUserMetadata(accessToken: string, data: Row): Promise<void> {
  await requestUser(accessToken, { data });
}

import { Platform } from 'react-native';
import type { AuthError, PostgrestError, User as SupabaseUser } from '@supabase/supabase-js';
import { AppError } from '../i18n/AppError';
import { readOptionalString } from './rowParsers';
import { removeStoredSession, supabase } from './supabaseClient';
import { withTimeLimit } from '../utils/withTimeLimit';
import { readUserMetadata, saveUserMetadata } from './userMetadata';
import type { User } from '../types/User';

const USERNAME_MIN = 3;
const USERNAME_MAX = 30;

/**
 * Haalt de spaties rond een gebruikersnaam weg en controleert de lengte (Story_008, BR-27).
 * Gebruikt bij registreren en bij wijzigen. Telt een emoji als één teken, net als de database.
 */
function cleanUsername(username: string): string {
  const clean = username.trim();
  const length = [...clean].length;
  if (length < USERNAME_MIN || length > USERNAME_MAX) {
    throw new AppError('errors.usernameLength', { min: USERNAME_MIN, max: USERNAME_MAX });
  }
  return clean;
}

/** Vertaalt een databasefout bij het wijzigen van de naam (Story_008, AC3 en AC4). */
function toUsernameError(error: PostgrestError): AppError {
  if (error.code === '23505') return new AppError('errors.usernameTaken');
  if (error.code === '23514') return new AppError('errors.usernameLength', { min: USERNAME_MIN, max: USERNAME_MAX });
  return new AppError('errors.usernameUpdate');
}

/** Vult de gebruiker aan met zijn profiel. De link van de profielfoto volgt pas als een scherm ze toont (Story_016). */
async function toAppUser(authUser: SupabaseUser): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .select('username, avatar_url')
    .eq('id', authUser.id)
    .maybeSingle();

  const metadataName: unknown = authUser.user_metadata.username;
  const fallbackName = typeof metadataName === 'string' ? metadataName : '';

  const username: unknown = error ? undefined : data?.username;
  return {
    id: authUser.id,
    email: authUser.email ?? '',
    username: typeof username === 'string' ? username : fallbackName,
    avatar: { path: data ? readOptionalString(data, 'avatar_url') : undefined },
  };
}

function toFriendlyError(error: AuthError): AppError {
  switch (error.code) {
    case 'invalid_credentials':
      return new AppError('errors.credentials');
    case 'user_already_exists':
    case 'email_exists':
      return new AppError('errors.emailTaken');
    case 'weak_password':
      return new AppError('errors.weakPassword');
    case 'email_address_invalid':
      return new AppError('errors.emailInvalid');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return new AppError('errors.tooManyAttempts');
    default:
      return new AppError('errors.generalInternet');
  }
}

/**
 * Zegt of registreren mislukte door een onverwachte fout op de server (Story_008, BR-28).
 *
 * Supabase stuurt `unexpected_failure` met HTTP-status 500, ook als de database een bezette naam weigert.
 * Bij status 500 geeft supabase-js de code niet door. Daarom telt ook de status zelf.
 * Geen verbinding (status 0) en een onbereikbare server (502 tot 504) horen hier niet bij.
 */
function isUnexpectedFailure(error: AuthError): boolean {
  return error.code === 'unexpected_failure' || error.status === 500;
}

/**
 * Zoekt na een onverwachte serverfout uit of de gebruikersnaam de oorzaak was (Story_008, BR-28).
 * Vraagt dat aan `is_username_taken` (006_username_taken.sql). Is de naam vrij of mislukt de controle,
 * dan volgt de algemene fout: de app beweert nooit zonder bewijs dat een naam bezet is.
 */
async function toUnexpectedRegisterError(username: string): Promise<AppError> {
  const { data } = await supabase.rpc('is_username_taken', { candidate: username });
  return new AppError(data === true ? 'errors.usernameTaken' : 'errors.registerFailed');
}

export async function login(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw toFriendlyError(error);
  }
  return toAppUser(data.user);
}

/**
 * Maakt een account en geeft de ingelogde gebruiker terug (Story_008, BR-27 en BR-28).
 * Gooit een fout in de taal van de app als de naam ongeldig of bezet is, als Supabase weigert, of als de e-mail nog bevestigd moet worden.
 */
export async function register(email: string, password: string, username: string): Promise<User> {
  const validUsername = cleanUsername(username);

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { username: validUsername } },
  });
  if (error && isUnexpectedFailure(error)) {
    throw await toUnexpectedRegisterError(validUsername);
  }
  if (error) {
    throw toFriendlyError(error);
  }
  if (!data.user || !data.session) {
    throw new AppError('errors.confirmEmail');
  }
  return toAppUser(data.user);
}

/**
 * Wijzigt de naam van de ingelogde gebruiker en geeft de bewaarde naam terug (Story_008, AC1, AC3, AC4 en AC6).
 *
 * `profiles` is de bron. Pas als dat lukt, volgt de metadata van Supabase Auth: die gebruikt de app
 * als ze zonder internet start. Mislukt alleen de metadata, dan is de naam toch gewijzigd en komt er geen fout.
 * Gooit een fout in de taal van de app als de naam ongeldig of bezet is, of als het bewaren mislukt.
 */
export async function updateUsername(username: string): Promise<string> {
  const validUsername = cleanUsername(username);

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new AppError('errors.usernameUpdate');
  }
  const { access_token: accessToken, user } = sessionData.session;

  // Met single() is het ook een fout als er geen rij gewijzigd is.
  const { error } = await supabase
    .from('profiles')
    .update({ username: validUsername })
    .eq('id', user.id)
    .select('username')
    .single();
  if (error) {
    throw toUsernameError(error);
  }

  try {
    await saveUserMetadata(accessToken, { username: validUsername });
    // De nieuwe login bevat de nieuwe naam, voor een start zonder internet. Anders dan `updateUser` kijkt Supabase hier
    // na het antwoord wel na of dezelfde login er nog staat (review N75).
    await withTimeLimit(() => supabase.auth.refreshSession());
  } catch {
    // De naam zelf is al bewaard.
  }
  return validUsername;
}

async function getAccessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new AppError('errors.notLoggedIn');
  return data.session.access_token;
}

/**
 * Zegt of dit account de uitleg van de app al zag, ook op een ander toestel (Story_026, BR-88).
 * Vraagt het vers aan Supabase: de bewaarde login kan ouder zijn. Gooit een fout als dat niet lukt, bijvoorbeeld offline.
 */
export async function hasSeenIntro(): Promise<boolean> {
  return (await readUserMetadata(await getAccessToken())).seen_intro === true;
}

/** Bewaart bij het account dat de uitleg gezien is (Story_026, AC2). Supabase voegt samen, dus de gebruikersnaam blijft staan. */
export async function markIntroSeen(): Promise<void> {
  await saveUserMetadata(await getAccessToken(), { seen_intro: true });
}

export async function logout(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw toFriendlyError(error);
  }
}

/**
 * Logt uit op dit toestel nadat het account verwijderd is, en wist de bewaarde sessie (Story_009, AC3, BR-02).
 * Supabase kan het uitloggen weigeren of niet bereikbaar zijn. Daarom wist de app de opslag daarna altijd zelf.
 * Gooit nooit een fout: het account bestaat niet meer, dus de gebruiker kan er niets mee.
 */
export async function clearSession(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  await removeStoredSession().catch(() => undefined);
}

export async function getCurrentUser(): Promise<User | undefined> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    return undefined;
  }
  return toAppUser(data.session.user);
}

/** Geeft het id van de ingelogde gebruiker, zonder extra aanvraag naar de database. Gooit een fout als niemand ingelogd is. */
export async function getCurrentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (userId === undefined) {
    throw new AppError('errors.notLoggedIn');
  }
  return userId;
}

export function onSignedOut(callback: () => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      callback();
    }
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Meldt dat Supabase de sessie vernieuwd heeft (Story_001, AC5).
 * Nodig als de app zonder internet startte met een verlopen token: de sessie komt dan pas later terug.
 * Alleen op native, want op web verandert het gedrag niet (BR-03).
 * Geeft een functie terug die het luisteren stopt.
 */
export function onSessionRefreshed(callback: () => void): () => void {
  if (Platform.OS === 'web') return () => undefined;

  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'TOKEN_REFRESHED') {
      callback();
    }
  });
  return () => data.subscription.unsubscribe();
}

import { clearSession } from './authService';
import { deleteAllMyPhotos } from './photoService';
import { supabase } from './supabaseClient';

/** Zegt niet dat het account nog bestaat: valt het antwoord weg, dan kan het al verwijderd zijn (Story_009, review N29). */
const ACCOUNT_DELETE_ERROR = "Je foto's zijn verwijderd, maar we weten niet zeker of je account weg is. Probeer opnieuw.";

/** Verwijdert de login en alle gegevens in de database, met de functie uit 004_delete_account.sql (Story_009, BR-31 tot BR-35). */
async function deleteAccountData(): Promise<void> {
  const { error } = await supabase.rpc('delete_own_account');
  if (error) {
    throw new Error(ACCOUNT_DELETE_ERROR);
  }
}

/**
 * Verwijdert het account van de ingelogde gebruiker, definitief (Story_009, ADR005).
 *
 * De volgorde ligt vast: eerst de foto's, dan het account, dan de sessie op het toestel. Zonder login mag de app
 * de foto's niet meer verwijderen. Mislukt een van de eerste twee stappen, dan stopt alles met een Nederlandse
 * fout en is opnieuw proberen veilig (AC7, AC8). De derde stap gooit nooit een fout, want het account is dan al weg.
 */
export async function deleteAccount(): Promise<void> {
  await deleteAllMyPhotos();
  await deleteAccountData();
  await clearSession();
}

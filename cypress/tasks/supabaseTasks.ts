/// <reference types="cypress" />
import crypto from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  E2E_GROUP_NAME,
  E2E_REVIEWS,
  FEED_REVIEW,
  LOCATION_CHECK_REVIEW,
  LOCATION_REVIEWS,
  PHOTO_REVIEWS,
  PLANTED_PHOTO_REVIEW,
  TEST_BEER_NAME,
  TESTGROEP_CODE,
  type E2eGroup,
  type HandedOverGroup,
  type LocationColumns,
  type PhotoAccess,
  type PhotoTestStart,
  type StoredUsername,
  type TestContext,
  type ThrowawayAccount,
} from '../support/testData';

interface Credentials {
  email: string;
  password: string;
}

interface SignedIn {
  client: SupabaseClient;
  userId: string;
}

type TestUser = 'test1' | 'test2';

/** Alleen een adres in deze vorm mag een taak verwijderen. Zo kan een fout in een test nooit een ander account wissen. */
const THROWAWAY_EMAIL = /^e2e-wegwerp-\d+@test\.be$/;

function readEnvFile(path: string): Record<string, string> {
  if (!existsSync(path)) return {};
  const values: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, '');
    values[key] = value;
  }
  return values;
}

function requireValue(source: Record<string, unknown>, key: string, where: string): string {
  const value = source[key];
  if (typeof value !== 'string' || value === '') {
    throw new Error(`${key} ontbreekt in ${where}.`);
  }
  return value;
}

function readId(row: unknown): string {
  if (typeof row === 'object' && row && 'id' in row && typeof row.id === 'string') {
    return row.id;
  }
  throw new Error('Supabase gaf een rij zonder id terug.');
}

export function registerSupabaseTasks(on: Cypress.PluginEvents, config: Cypress.PluginConfigOptions): void {
  const dotEnv = { ...readEnvFile(join(config.projectRoot, '.env')), ...process.env };
  const supabaseUrl = requireValue(dotEnv, 'EXPO_PUBLIC_SUPABASE_URL', '.env');
  const supabaseAnonKey = requireValue(dotEnv, 'EXPO_PUBLIC_SUPABASE_ANON_KEY', '.env');

  const env: Record<string, unknown> = config.env;
  const users: Record<TestUser, Credentials> = {
    test1: {
      email: requireValue(env, 'TEST1_EMAIL', 'cypress.env.json'),
      password: requireValue(env, 'TEST1_PASSWORD', 'cypress.env.json'),
    },
    test2: {
      email: requireValue(env, 'TEST2_EMAIL', 'cypress.env.json'),
      password: requireValue(env, 'TEST2_PASSWORD', 'cypress.env.json'),
    },
  };

  /** Testaccounts waarvan de uitleg al als gezien bewaard is. */
  const introSeen = new Set<TestUser>();

  const sessions = new Map<TestUser, Promise<SignedIn>>();

  async function doSignIn(user: TestUser): Promise<SignedIn> {
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.signInWithPassword(users[user]);
    if (error || !data.user) {
      throw new Error(`Inloggen als ${user} mislukt: ${error?.message ?? 'geen gebruiker'}`);
    }
    return { client, userId: data.user.id };
  }

  function signIn(user: TestUser): Promise<SignedIn> {
    const cached = sessions.get(user);
    if (cached !== undefined) return cached;
    const attempt = doSignIn(user);
    sessions.set(user, attempt);
    attempt.catch(() => sessions.delete(user));
    return attempt;
  }

  async function getTestgroepId(): Promise<string> {
    const { client } = await signIn('test1');
    const { data, error } = await client.from('groups').select('id').eq('invite_code', TESTGROEP_CODE).maybeSingle();
    if (error || !data) {
      throw new Error('Testgroep niet gevonden. Voer supabase/seed.sql uit in de SQL Editor.');
    }
    return readId(data);
  }

  /** Een client zonder login, of de client van een testaccount. */
  async function photoClient(user: TestUser | 'anon'): Promise<SupabaseClient> {
    if (user !== 'anon') return (await signIn(user)).client;
    return createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  async function getTestBeerId(client: SupabaseClient): Promise<string> {
    const { data, error } = await client.from('beers').select('id').ilike('name', TEST_BEER_NAME).limit(1).maybeSingle();
    if (error || !data) throw new Error('Testbier niet gevonden. Voer supabase/seed.sql uit in de SQL Editor.');
    return readId(data);
  }

  /** Logt in met een wegwerpaccount. Geeft undefined als het account niet (meer) bestaat. */
  async function signInThrowaway(email: string, password: string): Promise<SupabaseClient | undefined> {
    if (!THROWAWAY_EMAIL.test(email)) throw new Error(`${email} is geen wegwerpaccount van een test.`);
    const client = await photoClient('anon');
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (!error) return client;
    if (error.code === 'invalid_credentials') return undefined;
    throw new Error(`Inloggen met het wegwerpaccount mislukt: ${error.message}`);
  }

  async function readAvatar(user: TestUser): Promise<string> {
    const { client, userId } = await signIn(user);
    const { data, error } = await client.from('profiles').select('avatar_url').eq('id', userId).single();
    if (error) throw new Error(`Profielfoto van ${user} lezen mislukt: ${error.message}`);
    return typeof data.avatar_url === 'string' ? data.avatar_url : '';
  }

  async function writeAvatar(user: TestUser, path: string): Promise<void> {
    const { client, userId } = await signIn(user);
    const { error } = await client.from('profiles').update({ avatar_url: path }).eq('id', userId).select('id').single();
    if (error) throw new Error(`Profielfoto van ${user} zetten mislukt: ${error.message}`);
  }

  async function removeE2eGroups(): Promise<string[]> {
    const { client, userId } = await signIn('test1');
    const { data, error } = await client.from('groups').delete().eq('created_by', userId).eq('name', E2E_GROUP_NAME).select('id, photo_url');
    if (error) throw new Error(`Testgroepen opruimen mislukt: ${error.message}`);
    return data.map((row) => (typeof row.photo_url === 'string' ? row.photo_url : ''));
  }

  async function setTestgroepMembership(isMember: boolean): Promise<void> {
    const groupId = await getTestgroepId();
    const { client, userId } = await signIn('test2');
    const { error } = isMember
      ? await client.rpc('join_group_by_code', { code: TESTGROEP_CODE })
      : await client.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId);
    if (error) throw new Error(`Lidmaatschap van Testgroep zetten mislukt: ${error.message}`);
  }

  on('task', {
    async isTest2InTestgroep(): Promise<boolean> {
      const groupId = await getTestgroepId();
      const { client, userId } = await signIn('test2');
      const { data, error } = await client.from('group_members').select('user_id').eq('group_id', groupId).eq('user_id', userId);
      if (error) throw new Error(`Lidmaatschap lezen mislukt: ${error.message}`);
      return data.length > 0;
    },

    /** Geeft het pad in photo_url van de testrating van test1. */
    async getPhotoPath(review: string): Promise<string> {
      const { client, userId } = await signIn('test1');
      const { data, error } = await client.from('ratings').select('photo_url').eq('user_id', userId).eq('review', review).single();
      if (error) throw new Error(`Testrating "${review}" lezen mislukt: ${error.message}`);
      return requireValue(data, 'photo_url', `de rating "${review}"`);
    },

    /** Leest het bewaarde bestand als eigenaar, in base64. */
    async readStoredPhoto(path: string): Promise<string> {
      const { client } = await signIn('test1');
      const { data, error } = await client.storage.from('photos').download(path);
      if (error) throw new Error(`Foto lezen als eigenaar mislukt: ${error.message}`);
      return Buffer.from(await data.arrayBuffer()).toString('base64');
    },

    /**
     * Vraagt een nieuwe link en het bestand zelf. De unieke URL slaat de cache van Supabase over: die geeft een foto
     * die je al eens ophaalde nog tot 1 uur terug, ook als de leesregels ze intussen weigeren.
     */
    async getPhotoAccess({ user, path }: { user: TestUser | 'anon'; path: string }): Promise<PhotoAccess> {
      const client = await photoClient(user);
      const signed = await client.storage.from('photos').createSignedUrl(path, 60);
      const { data } = await client.auth.getSession();
      const downloaded = await fetch(`${supabaseUrl}/storage/v1/object/photos/${path}?test=${Date.now()}`, {
        headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${data.session?.access_token ?? supabaseAnonKey}` },
      });
      return { signedUrl: !signed.error, download: downloaded.ok };
    },

    /** test2 zet het pad van andermans foto in een eigen rating (Story_003, AC4). */
    async plantPhotoPath(path: string): Promise<boolean> {
      const { client } = await signIn('test2');
      const { error } = await client
        .from('ratings')
        .insert({ beer_id: await getTestBeerId(client), score: 1, review: PLANTED_PHOTO_REVIEW, photo_url: path });
      if (error) throw new Error(`Rating met vreemd pad maken mislukt: ${error.message}`);
      return true;
    },

    /** Geeft de fout terug die test2 krijgt bij het uploaden in de map van test1, of een lege tekst als het toch lukt (BR-10). */
    async uploadToTest1Folder(): Promise<string> {
      const [{ userId }, { client }] = await Promise.all([signIn('test1'), signIn('test2')]);
      const path = `${userId}/e2e-indringer.jpg`;
      const { error } = await client.storage.from('photos').upload(path, Buffer.from([0xff, 0xd8]), { contentType: 'image/jpeg' });
      if (error) return error.message;
      await (await signIn('test1')).client.storage.from('photos').remove([path]);
      return '';
    },

    /** test2 probeert de foto van test1 te verwijderen. Geeft het aantal verwijderde bestanden terug (BR-10). */
    async removeAsTest2(path: string): Promise<number> {
      const { client } = await signIn('test2');
      const { data } = await client.storage.from('photos').remove([path]);
      return data?.length ?? 0;
    },

    /** Verwijdert alleen de ratings van deze test, en alleen de foto's die eraan hangen. */
    async deletePhotoRatings(): Promise<number> {
      let deleted = 0;
      for (const user of ['test1', 'test2'] satisfies TestUser[]) {
        const { client, userId } = await signIn(user);
        const { data, error } = await client
          .from('ratings')
          .select('id, photo_url')
          .eq('user_id', userId)
          .in('review', [...PHOTO_REVIEWS, ...LOCATION_REVIEWS]);
        if (error) throw new Error(`Fotoratings zoeken mislukt: ${error.message}`);

        const ownPaths = data.map((row) => String(row.photo_url)).filter((path) => path.startsWith(`${userId}/`));
        if (ownPaths.length > 0) {
          const { error: photoError } = await client.storage.from('photos').remove(ownPaths);
          if (photoError) throw new Error(`Testfoto's opruimen mislukt: ${photoError.message}`);
        }
        const { error: ratingError } = await client.from('ratings').delete().in('id', data.map(readId));
        if (ratingError) throw new Error(`Fotoratings opruimen mislukt: ${ratingError.message}`);
        deleted += data.length;
      }
      return deleted;
    },

    /** Maakt als test1 een rating met deze locatiekolommen, gedeeld met Testgroep of met niemand (Story_005). */
    async createLocationRating({ review, columns, shared }: { review: string; columns: LocationColumns; shared: boolean }): Promise<boolean> {
      const { client } = await signIn('test1');
      const { data, error } = await client
        .from('ratings')
        .insert({ beer_id: await getTestBeerId(client), score: 4, review, ...columns })
        .select('id')
        .single();
      if (error) throw new Error(`Rating met locatie maken mislukt: ${error.message}`);
      if (!shared) return true;
      const { error: shareError } = await client
        .from('rating_shares')
        .insert({ rating_id: readId(data), group_id: await getTestgroepId() });
      if (shareError) throw new Error(`Rating met locatie delen mislukt: ${shareError.message}`);
      return true;
    },

    /** Geeft de foutcode en de naam van de check die een rating weigert, of "aanvaard" (Story_005, AC8). */
    async tryLocationColumns(columns: LocationColumns): Promise<string> {
      const { client } = await signIn('test1');
      const { error } = await client
        .from('ratings')
        .insert({ beer_id: await getTestBeerId(client), score: 1, review: LOCATION_CHECK_REVIEW, ...columns });
      return error ? `${error.code} ${error.message}` : 'aanvaard';
    },

    /** Leest de locatie van een rating van test1 rechtstreeks uit de database, als dit account (Story_005, BR-16). */
    async readLocations({ user, review }: { user: TestUser | 'anon'; review: string }): Promise<unknown[]> {
      const { userId } = await signIn('test1');
      const client = await photoClient(user);
      const { data, error } = await client
        .from('ratings')
        .select('latitude, longitude, location_label')
        .eq('user_id', userId)
        .eq('review', review);
      if (error) throw new Error(`Locatie lezen als ${user} mislukt: ${error.message}`);
      return data;
    },

    /** Logt de testaccounts hierna opnieuw in. Nodig na login.cy.ts: uitloggen in de app beëindigt elke sessie van dat account. */
    forgetSessions(): boolean {
      sessions.clear();
      return true;
    },

    /** Leest de eigen naam van een testaccount, uit `profiles` en uit de metadata (Story_008). */
    async readUsername(user: TestUser): Promise<StoredUsername> {
      const { client, userId } = await signIn(user);
      const { data, error } = await client.from('profiles').select('username').eq('id', userId).single();
      if (error) throw new Error(`Naam van ${user} lezen mislukt: ${error.message}`);
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError) throw new Error(`Metadata van ${user} lezen mislukt: ${authError.message}`);
      const metadata: unknown = auth.user.user_metadata.username;
      return { profile: requireValue(data, 'username', 'profiles'), metadata: typeof metadata === 'string' ? metadata : '' };
    },

    /** Zet de naam van een testaccount terug zoals ze was, zonder langs de app te gaan (Story_008). */
    async restoreUsername({ user, stored }: { user: TestUser; stored: StoredUsername }): Promise<boolean> {
      const { client, userId } = await signIn(user);
      const { error } = await client.from('profiles').update({ username: stored.profile }).eq('id', userId).select('id').single();
      if (error) throw new Error(`Naam van ${user} herstellen mislukt: ${error.message}`);
      const { error: authError } = await client.auth.updateUser({ data: { username: stored.metadata } });
      if (authError) throw new Error(`Metadata van ${user} herstellen mislukt: ${authError.message}`);
      return true;
    },

    /** Geeft de foutcode als test1 deze naam rechtstreeks in de database zet, zonder de controle van de app, of "aanvaard" (Story_008). */
    async tryOwnUsername(username: string): Promise<string> {
      const { client, userId } = await signIn('test1');
      const { error } = await client.from('profiles').update({ username }).eq('id', userId).select('id').single();
      return error ? error.code : 'aanvaard';
    },

    /** Probeert de naam van test1 te wijzigen als een ander. Geeft het aantal gewijzigde rijen terug (Story_008, AC6). */
    async renameTest1As(user: 'test2' | 'anon'): Promise<number> {
      const { userId } = await signIn('test1');
      const client = await photoClient(user);
      const { data } = await client.from('profiles').update({ username: 'E2E-indringer' }).eq('id', userId).select('id');
      return data?.length ?? 0;
    },

    /**
     * Roept de functie van 004_delete_account.sql aan zonder login en geeft de foutcode terug, of "aanvaard" (Story_009, AC9).
     * Doe dit nooit met een ingelogde client: dat verwijdert het account definitief. Alleen `deleteThrowawayAccount` mag dat.
     */
    async tryDeleteAccountAsAnon(): Promise<string> {
      const client = await photoClient('anon');
      const { error } = await client.rpc('delete_own_account');
      return error ? error.code : 'aanvaard';
    },

    /**
     * Stopt met een duidelijke fout als registreren niet meteen een login geeft. Zo vertrekt er nooit een bevestigingsmail.
     * De instellingen zijn openbaar te lezen met de anon key.
     */
    async requireOpenSignup(): Promise<boolean> {
      const response = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } });
      if (!response.ok) throw new Error(`Instellingen van Supabase Auth lezen mislukt: status ${response.status}`);
      const settings: unknown = await response.json();
      if (typeof settings !== 'object' || !settings) throw new Error('Supabase Auth gaf geen instellingen terug.');
      if ('disable_signup' in settings && settings.disable_signup === true) {
        throw new Error('Registreren staat uit in Supabase. De registratietest kan niet draaien.');
      }
      if (!('mailer_autoconfirm' in settings) || settings.mailer_autoconfirm !== true) {
        throw new Error('Supabase vraagt e-mailbevestiging. De registratietest kan niet draaien. Zet "Confirm email" uit of test met de hand.');
      }
      return true;
    },

    /** Kijkt of inloggen met een wegwerpaccount nog lukt. Alleen "foute gegevens" telt als weg, elke andere fout niet. */
    async throwawayAccountExists({ email, password }: ThrowawayAccount): Promise<boolean> {
      return (await signInThrowaway(email, password)) !== undefined;
    },

    /** Vangnet als de test halfweg stopt: verwijdert het wegwerpaccount zonder de app. Geeft false als het al weg was. */
    async deleteThrowawayAccount({ email, password }: ThrowawayAccount): Promise<boolean> {
      const client = await signInThrowaway(email, password);
      if (client === undefined) return false;
      const { error } = await client.rpc('delete_own_account');
      if (error) throw new Error(`Wegwerpaccount ${email} opruimen mislukt: ${error.message}`);
      return true;
    },

    /** Geeft de code van de groep die de test net als test1 maakte. */
    async getE2eGroupCode(groupId: string): Promise<string> {
      const { client } = await signIn('test1');
      const { data, error } = await client.from('groups').select('invite_code').eq('id', groupId).eq('name', E2E_GROUP_NAME).single();
      if (error) throw new Error(`Testgroep van de app lezen mislukt: ${error.message}`);
      return requireValue(data, 'invite_code', 'groups');
    },

    /** Verwijdert alleen groepen die test1 zelf maakte en die precies de testnaam hebben. */
    async deleteE2eGroups(): Promise<number> {
      return (await removeE2eGroups()).length;
    },

    /** Geeft het aantal bieren met precies deze naam. Een bier is niet te verwijderen, dus een test mag er geen bijmaken. */
    async countBeers(name: string): Promise<number> {
      const { client } = await signIn('test1');
      const { count, error } = await client.from('beers').select('id', { count: 'exact', head: true }).eq('name', name);
      if (error) throw new Error(`Bieren tellen mislukt: ${error.message}`);
      return count ?? 0;
    },

    /** Geeft het id van Testbier. */
    async getTestBeer(): Promise<string> {
      return getTestBeerId((await signIn('test1')).client);
    },

    /** Geeft het aantal rijen dat een bezoeker zonder login in een tabel ziet. Een geweigerde aanvraag telt als 0 (BR-16). */
    async countRowsAsAnon(table: string): Promise<number> {
      const client = await photoClient('anon');
      const { data } = await client.from(table).select('*').limit(1);
      return data?.length ?? 0;
    },

    /** Geeft per tabel het aantal rijen van Testgroep dat test2 ziet, en of hij de ratings van test1 ziet. */
    async readTestgroepAsTest2(): Promise<Record<string, number>> {
      const groupId = await getTestgroepId();
      const { client } = await signIn('test2');
      const [groups, members, shares] = await Promise.all([
        client.from('groups').select('id').eq('id', groupId),
        client.from('group_members').select('user_id').eq('group_id', groupId),
        client.from('rating_shares').select('rating_id').eq('group_id', groupId),
      ]);
      return { groups: groups.data?.length ?? 0, members: members.data?.length ?? 0, shares: shares.data?.length ?? 0 };
    },

    /**
     * test2, geen lid van Testgroep, probeert te schrijven waar dat niet mag. Geeft per poging de foutcode of "aanvaard".
     * Lukt het toch, dan ruimen `leaveTestgroep` en `deleteE2eRatings` de rijen op.
     */
    async tryForbiddenWritesAsTest2(): Promise<Record<string, string>> {
      const [groupId, { userId: test1Id }, { client, userId }] = await Promise.all([getTestgroepId(), signIn('test1'), signIn('test2')]);
      const beerId = await getTestBeerId(client);
      const join = await client.from('group_members').insert({ group_id: groupId, user_id: userId });
      const forged = await client.from('ratings').insert({ user_id: test1Id, beer_id: beerId, score: 1, review: FEED_REVIEW });
      const own = await client.from('ratings').insert({ beer_id: beerId, score: 1, review: PLANTED_PHOTO_REVIEW }).select('id').single();
      if (own.error) throw new Error(`Eigen rating van test2 maken mislukt: ${own.error.message}`);
      const share = await client.from('rating_shares').insert({ rating_id: readId(own.data), group_id: groupId });
      await client.from('ratings').delete().eq('id', readId(own.data));
      const renamed = await client.from('groups').update({ name: 'E2E-indringer' }).eq('id', groupId).select('id');
      return {
        join: join.error?.code ?? 'aanvaard',
        forgedRating: forged.error?.code ?? 'aanvaard',
        shareToOtherGroup: share.error?.code ?? 'aanvaard',
        renameGroup: (renamed.data?.length ?? 0) === 0 ? 'niets gewijzigd' : 'aanvaard',
      };
    },

    /** Leest het pad van de eigen profielfoto van een testaccount. Leeg als er geen is (Story_016). */
    async readAvatarPath(user: TestUser): Promise<string> {
      return readAvatar(user);
    },

    /** Zet het pad van de profielfoto rechtstreeks, zonder een bestand te wissen. Zo blijft een foto die er vooraf stond bestaan. */
    async writeAvatarPath({ user, path }: { user: TestUser; path: string }): Promise<boolean> {
      await writeAvatar(user, path);
      return true;
    },

    /** test2 probeert de profielfoto van test1 leeg te maken. Geeft het aantal gewijzigde rijen terug. */
    async clearAvatarOfTest1AsTest2(): Promise<number> {
      const [{ userId }, { client }] = await Promise.all([signIn('test1'), signIn('test2')]);
      const { data } = await client.from('profiles').update({ avatar_url: '' }).eq('id', userId).select('id');
      return data?.length ?? 0;
    },

    /**
     * Ruimt `photo-banner-database.cy.ts` op. Elke stap loopt, ook als een vorige mislukte. Pas op het einde volgt één fout (review N65).
     * Wat vooraf niet gelezen is, blijft zoals het is.
     */
    async restorePhotoTest({ avatars, wasMember, seenPaths }: PhotoTestStart): Promise<boolean> {
      const errors: string[] = [];
      const paths = new Set(seenPaths);
      const step = async (work: () => Promise<void>) => {
        try {
          await work();
        } catch (e) {
          errors.push(e instanceof Error ? e.message : String(e));
        }
      };

      await step(async () => {
        if (avatars === undefined) return;
        const current = await readAvatar('test1');
        await writeAvatar('test1', avatars.test1);
        paths.add(current);
      });
      await step(async () => {
        if (avatars !== undefined) await writeAvatar('test2', avatars.test2);
      });
      await step(async () => {
        if (wasMember !== undefined) await setTestgroepMembership(wasMember);
      });
      await step(async () => (await removeE2eGroups()).forEach((path) => paths.add(path)));
      await step(async () => {
        const { client, userId } = await signIn('test1');
        // Een foto die nog in gebruik is, bijvoorbeeld omdat terugzetten mislukte, blijft staan.
        const inUse = await readAvatar('test1');
        const leftovers = [...paths].filter((path) => path.startsWith(`${userId}/`) && path !== inUse && path !== avatars?.test1);
        if (leftovers.length === 0) return;
        const { error } = await client.storage.from('photos').remove(leftovers);
        if (error) throw new Error(`Testfoto's opruimen mislukt: ${error.message}`);
      });

      if (errors.length > 0) throw new Error(`Opruimen is niet volledig gelukt:\n${errors.join('\n')}`);
      return true;
    },

    /**
     * Een wegwerpaccount maakt een groep met banner, test1 wordt lid, en de maker verwijdert zijn account (Story_017 AC6, BR-67).
     * Zelfde volgorde als de app: eerst de foto's, dan het account. `deleteThrowawayAccount` is het vangnet als het halfweg stopt.
     */
    async handOverBannerGroup({ email, password, username }: ThrowawayAccount): Promise<HandedOverGroup> {
      if (!THROWAWAY_EMAIL.test(email)) throw new Error(`${email} is geen wegwerpaccount van een test.`);
      const maker = await photoClient('anon');
      const { data: auth, error: signUpError } = await maker.auth.signUp({ email, password, options: { data: { username } } });
      if (signUpError || !auth.user || !auth.session) throw new Error(`Wegwerpaccount maken mislukt: ${signUpError?.message ?? 'geen login'}`);

      const { data: group, error: groupError } = await maker.from('groups').insert({ name: E2E_GROUP_NAME }).select('id, invite_code').single();
      if (groupError) throw new Error(`Groep van het wegwerpaccount maken mislukt: ${groupError.message}`);
      const groupId = readId(group);
      const { client: test1, userId: test1Id } = await signIn('test1');
      const { error: joinError } = await test1.rpc('join_group_by_code', { code: requireValue(group, 'invite_code', 'groups') });
      if (joinError) throw new Error(`test1 kon de groep niet joinen: ${joinError.message}`);

      const path = `${auth.user.id}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await maker.storage.from('photos').upload(path, Buffer.from([0xff, 0xd8]), { contentType: 'image/jpeg' });
      if (uploadError) throw new Error(`Banner uploaden mislukt: ${uploadError.message}`);
      const { error: bannerError } = await maker.from('groups').update({ photo_url: path }).eq('id', groupId).select('id').single();

      const read = async () => {
        const { data, error } = await test1.from('groups').select('photo_url, created_by').eq('id', groupId).single();
        if (error) throw new Error(`Groep lezen als test1 mislukt: ${error.message}`);
        return { banner: typeof data.photo_url === 'string' ? data.photo_url : '', creator: String(data.created_by) };
      };
      const before = await read();
      const { error: removeError } = await maker.storage.from('photos').remove([path]);
      const { error: deleteError } = await maker.rpc('delete_own_account');
      const error = bannerError ?? removeError ?? deleteError;
      if (error) throw new Error(`Banner zetten of account verwijderen mislukt: ${error.message}`);
      const after = await read();
      return { bannerBefore: before.banner, bannerAfter: after.banner, isTest1Creator: after.creator === test1Id };
    },

    /** Maakt als test1 een groep met de testnaam. `deleteE2eGroups` ruimt ze op. */
    async createE2eGroup(): Promise<E2eGroup> {
      const { client } = await signIn('test1');
      const { data, error } = await client.from('groups').insert({ name: E2E_GROUP_NAME }).select('id, invite_code').single();
      if (error) throw new Error(`Testgroep maken mislukt: ${error.message}`);
      return { id: readId(data), code: requireValue(data, 'invite_code', 'groups') };
    },

    async joinE2eGroup(code: string): Promise<boolean> {
      const { client } = await signIn('test2');
      const { error } = await client.rpc('join_group_by_code', { code });
      if (error) throw new Error(`test2 kon de testgroep niet joinen: ${error.message}`);
      return true;
    },

    async leaveE2eGroup(groupId: string): Promise<boolean> {
      const { client, userId } = await signIn('test2');
      const { error } = await client.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId);
      if (error) throw new Error(`test2 kon de testgroep niet verlaten: ${error.message}`);
      return true;
    },

    async readBannerPath(groupId: string): Promise<string> {
      const { client } = await signIn('test1');
      const { data, error } = await client.from('groups').select('photo_url').eq('id', groupId).single();
      if (error) throw new Error(`Banner lezen mislukt: ${error.message}`);
      return typeof data.photo_url === 'string' ? data.photo_url : '';
    },

    /** Zet het pad van de banner rechtstreeks, zonder de app. Geeft de foutcode, of het aantal gewijzigde rijen (Story_017, AC3 en AC5). */
    async tryBannerPath({ user, groupId, path }: { user: TestUser | 'anon'; groupId: string; path: string }): Promise<string> {
      const client = await photoClient(user);
      const { data, error } = await client.from('groups').update({ photo_url: path }).eq('id', groupId).select('id');
      return error ? error.code : `${data.length} gewijzigd`;
    },

    /**
     * Kijkt of 008_group_banner.sql uitgevoerd is, met een ongeldig pad op de testgroep zelf. Met 008 weigert de check dat.
     * Zonder 008 lukt het, en dan maakt deze taak het pad meteen weer leeg.
     */
    async isBannerMigrationApplied(groupId: string): Promise<boolean> {
      const { client } = await signIn('test1');
      const { error } = await client.from('groups').update({ photo_url: 'e2e-controle' }).eq('id', groupId).eq('name', E2E_GROUP_NAME).select('id').single();
      if (error?.code === '23514') return true;
      if (error) throw new Error(`Nakijken of 008 uitgevoerd is, mislukt: ${error.message}`);
      const { error: resetError } = await client.from('groups').update({ photo_url: '' }).eq('id', groupId).select('id').single();
      if (resetError) throw new Error(`Testgroep herstellen mislukt: ${resetError.message}`);
      console.warn('OVERGESLAGEN: 008_group_banner.sql is nog niet uitgevoerd in Supabase. De bannertests die ze nodig hebben, lopen niet.');
      return false;
    },

    /**
     * Bewaart bij test1 en test2 dat ze de uitleg zagen, zodat ze niet over Home komt (Story_026). Eén keer per run.
     * Met een eigen sessie, want de gedeelde sessies horen pas te starten als een test ze nodig heeft.
     */
    async markIntroSeen(): Promise<boolean> {
      for (const user of ['test1', 'test2'] satisfies TestUser[]) {
        if (introSeen.has(user)) continue;
        const { client } = await doSignIn(user);
        const { error } = await client.auth.updateUser({ data: { seen_intro: true } });
        if (error) throw new Error(`Uitleg van ${user} als gezien bewaren mislukt: ${error.message}`);
        await client.auth.signOut({ scope: 'local' });
        introSeen.add(user);
      }
      return true;
    },

    /** Leest de metadata van een wegwerpaccount, zoals Supabase ze bewaart (Story_026). */
    async readThrowawayMetadata({ email, password }: ThrowawayAccount): Promise<Record<string, unknown>> {
      const client = await signInThrowaway(email, password);
      if (client === undefined) throw new Error('Het wegwerpaccount bestaat niet.');
      const { data, error } = await client.auth.getUser();
      if (error) throw new Error(`Metadata lezen mislukt: ${error.message}`);
      return data.user.user_metadata;
    },

    /** Kijkt of 009_likes.sql uitgevoerd is, zonder iets te wijzigen (Story_025). */
    async isLikesMigrationApplied(): Promise<boolean> {
      const { client } = await signIn('test1');
      const { error } = await client.from('rating_likes').select('id').limit(1);
      if (!error) return true;
      if (!['PGRST205', '42P01'].includes(error.code)) throw new Error(`Nakijken of 009 uitgevoerd is, mislukt: ${error.message}`);
      console.warn('OVERGESLAGEN: 009_likes.sql is nog niet uitgevoerd in Supabase. De tests met echte likes lopen niet.');
      return false;
    },

    /** Geeft een like zonder de app, eventueel in andermans naam. Geeft de foutcode of "gelukt" (Story_025, AC5). */
    async tryLike({ user, ratingId, asUserId }: { user: TestUser | 'anon'; ratingId: string; asUserId?: string }): Promise<string> {
      const client = await photoClient(user);
      const { error } = await client.from('rating_likes').insert({ rating_id: ratingId, ...(asUserId !== undefined ? { user_id: asUserId } : {}) });
      return error ? error.code : 'gelukt';
    },

    /** Haalt de like van iemand weg. Geeft het aantal verwijderde rijen. */
    async tryUnlike({ user, ratingId, ofUserId }: { user: TestUser | 'anon'; ratingId: string; ofUserId: string }): Promise<number> {
      const client = await photoClient(user);
      const { data } = await client.from('rating_likes').delete().eq('rating_id', ratingId).eq('user_id', ofUserId).select('id');
      return data?.length ?? 0;
    },

    /** De ids van wie een rating likete, zoals dit account ze ziet. Een geweigerde aanvraag telt als niemand. */
    async readLikers({ user, ratingId }: { user: TestUser | 'anon'; ratingId: string }): Promise<string[]> {
      const client = await photoClient(user);
      const { data } = await client.from('rating_likes').select('user_id').eq('rating_id', ratingId).order('created_at');
      return (data ?? []).map((row) => String(row.user_id));
    },

    /**
     * Een nieuw wegwerpaccount wordt lid van Testgroep en liket een rating. Geeft het aantal likes dat het dan ziet (Story_025, BR-85).
     * `deleteThrowawayAccount` verwijdert het account.
     */
    async likeAsThrowaway({ account, ratingId }: { account: ThrowawayAccount; ratingId: string }): Promise<number> {
      const { email, password, username } = account;
      if (!THROWAWAY_EMAIL.test(email)) throw new Error(`${email} is geen wegwerpaccount van een test.`);
      const client = await photoClient('anon');
      const { error: signUpError } = await client.auth.signUp({ email, password, options: { data: { username } } });
      if (signUpError) throw new Error(`Wegwerpaccount maken mislukt: ${signUpError.message}`);
      const { error: joinError } = await client.rpc('join_group_by_code', { code: TESTGROEP_CODE });
      if (joinError) throw new Error(`Wegwerpaccount kon Testgroep niet joinen: ${joinError.message}`);
      const { error: likeError } = await client.from('rating_likes').insert({ rating_id: ratingId });
      if (likeError) throw new Error(`Like van het wegwerpaccount mislukt: ${likeError.message}`);
      const { data, error } = await client.from('rating_likes').select('id').eq('rating_id', ratingId);
      if (error) throw new Error(`Likes lezen mislukt: ${error.message}`);
      return data.length;
    },

    async getTestContext(): Promise<TestContext> {
      const [groupId, test1, test2] = await Promise.all([getTestgroepId(), signIn('test1'), signIn('test2')]);
      return { groupId, test1Id: test1.userId, test2Id: test2.userId };
    },

    async countTest1Ratings(): Promise<number> {
      const { client, userId } = await signIn('test1');
      const { count, error } = await client
        .from('ratings')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
      if (error) throw new Error(`Ratings tellen mislukt: ${error.message}`);
      return count ?? 0;
    },

    async deleteE2eRatings(): Promise<number> {
      const { client, userId } = await signIn('test1');
      const { data, error } = await client
        .from('ratings')
        .delete()
        .eq('user_id', userId)
        .in('review', E2E_REVIEWS)
        .select('id');
      if (error) throw new Error(`Testratings opruimen mislukt: ${error.message}`);
      return data.length;
    },

    async createFeedRating(): Promise<string> {
      const { client } = await signIn('test1');
      const groupId = await getTestgroepId();

      const { data: beer, error: beerError } = await client
        .from('beers')
        .select('id')
        .ilike('name', TEST_BEER_NAME)
        .limit(1)
        .maybeSingle();
      if (beerError || !beer) {
        throw new Error('Testbier niet gevonden. Voer supabase/seed.sql uit in de SQL Editor.');
      }

      const { data: rating, error: ratingError } = await client
        .from('ratings')
        .insert({ beer_id: readId(beer), score: 5, review: FEED_REVIEW })
        .select('id')
        .single();
      if (ratingError) throw new Error(`Feed-rating maken mislukt: ${ratingError.message}`);
      const ratingId = readId(rating);

      const { error: shareError } = await client.from('rating_shares').insert({ rating_id: ratingId, group_id: groupId });
      if (shareError) throw new Error(`Feed-rating delen mislukt: ${shareError.message}`);
      return ratingId;
    },

    async joinTestgroep(): Promise<boolean> {
      await setTestgroepMembership(true);
      return true;
    },

    async leaveTestgroep(): Promise<boolean> {
      await setTestgroepMembership(false);
      return true;
    },
  });
}

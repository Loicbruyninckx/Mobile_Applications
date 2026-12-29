import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { getPhotoChangeClient } from './photoChangeClient';
import { supabase } from './supabaseClient';
import { getSignedPhotoUrls, removeStoredPhoto, replaceStoredPhoto, toSaveError, toStoredPhoto, type PhotoSlot } from './photoService';
import { addPhotoLinks, getFeedPhotoPaths, readFeedRatings } from './feedService';
import { GROUP_COLUMNS, INVALID_ID, readNestedRow, readOptionalNumber, readOptionalString, readString, toGroup, type Row } from './rowParsers';
import type { PostgrestError } from '@supabase/supabase-js';
import type { Group, GroupDetail, GroupListItem, GroupWithMemberCount, JoinGroupResult } from '../types/Group';
import type { GroupMemberWithProfile } from '../types/GroupMember';
import type { StoredPhoto } from '../types/Photo';

export const GROUP_NAME_MAX = 50;
export const INVITE_CODE_LENGTH = 6;

const QR_PREFIX = 'BIERAPP:';
const GROUP_QR_PATTERN = /^BIERAPP:([A-Z0-9]{6})$/;

function readMemberCount(row: Row): number {
  const value = row.group_members;
  if (!Array.isArray(value)) return 0;
  const first: unknown = value[0];
  if (typeof first !== 'object' || !first) return 0;
  return readOptionalNumber(Object.fromEntries(Object.entries(first)), 'count') ?? 0;
}

/**
 * Haalt de groepen van de ingelogde gebruiker op, met het aantal leden.
 * Controleert eerst of er een sessie is. Zonder sessie, bijvoorbeeld als het vernieuwen mislukte, geeft de database
 * een lege lijst in plaats van een fout. Dat zou lijken op "geen groep" (Story_007, review N22).
 * Gooit een fout in de taal van de app als er geen sessie is of als het laden mislukt.
 */
export async function getMyGroups(): Promise<GroupWithMemberCount[]> {
  await getCurrentUserId().catch(() => {
    throw new AppError('errors.groupsLoad');
  });

  const { data, error } = await supabase
    .from('groups')
    .select(`${GROUP_COLUMNS}, group_members(count)`)
    .order('name');
  if (error) {
    throw new AppError('errors.groupsLoad');
  }
  return data.map((row: Row) => ({ ...toGroup(row), memberCount: readMemberCount(row) }));
}

/** Haalt de groepen op voor de lijst op Groepen, met alle banners in één aanvraag (Story_017, AC1). */
export async function getMyGroupList(): Promise<GroupListItem[]> {
  const groups = await getMyGroups();
  const signed = await getSignedPhotoUrls(groups.map((group) => group.photoUrl));
  return groups.map((group) => ({ ...group, bannerUri: group.photoUrl !== undefined ? signed.get(group.photoUrl) : undefined }));
}

/**
 * Haalt één groep op. Controleert eerst of er een sessie is, zoals `getMyGroups`. Anders lijkt een verlopen sessie
 * op een groep die niet bestaat (Story_007, review N35).
 * Gooit een fout in de taal van de app als er geen sessie is, als het laden mislukt of als je de groep niet mag zien.
 */
export async function getGroup(groupId: string): Promise<Group> {
  await getCurrentUserId().catch(() => {
    throw new AppError('errors.groupLoad');
  });

  const { data, error } = await supabase.from('groups').select(GROUP_COLUMNS).eq('id', groupId).maybeSingle();
  if (error && error.code !== INVALID_ID) {
    throw new AppError('errors.groupLoad');
  }
  if (!data) {
    throw new AppError('errors.groupMissing');
  }
  return toGroup(data);
}

export async function getGroupMembers(groupId: string): Promise<GroupMemberWithProfile[]> {
  const { data, error } = await supabase
    .from('group_members')
    .select('user_id, joined_at, profile:profiles(username, avatar_url)')
    .eq('group_id', groupId)
    .order('joined_at');
  if (error) {
    throw new AppError('errors.membersLoad');
  }
  return data.map((row: Row) => {
    const profile = readNestedRow(row, 'profile');
    return {
      userId: readString(row, 'user_id'),
      username: profile !== undefined ? readString(profile, 'username') : undefined,
      avatarUrl: profile !== undefined ? readOptionalString(profile, 'avatar_url') : undefined,
      joinedAt: readString(row, 'joined_at'),
    };
  });
}

/**
 * Haalt alles op voor het groepsdetail, met het begin van de feed (Story_022, AC2).
 * De banner, de foto's van de leden en die van de feed krijgen hun link in één aanvraag (Story_016 en Story_017, AC1).
 * Gooit een fout in de taal van de app als de groep of de leden niet te laden zijn. Een foto zonder link is geen fout.
 * Mislukt alleen de feed, dan staat die fout in het resultaat.
 */
export async function getGroupDetail(groupId: string, feedCount?: number): Promise<GroupDetail> {
  const [group, members, feed] = await Promise.all([
    getGroup(groupId),
    getGroupMembers(groupId),
    readFeedRatings({ groupIds: [groupId] }, { count: feedCount }).catch((error: unknown) => ({ error })),
  ]);
  const feedPaths = 'error' in feed ? [] : getFeedPhotoPaths(feed.ratings);
  const signed = await getSignedPhotoUrls([group.photoUrl, ...members.map((member) => member.avatarUrl), ...feedPaths]);
  const toUri = (path: string | undefined) => (path !== undefined ? signed.get(path) : undefined);
  return {
    group,
    banner: { path: group.photoUrl, uri: toUri(group.photoUrl) },
    members: members.map((member) => ({ ...member, avatarUri: toUri(member.avatarUrl) })),
    feed: 'error' in feed ? feed : { page: { ratings: addPhotoLinks(feed.ratings, signed), nextCursor: feed.nextCursor } },
  };
}

/** `PGRST116` is geen enkele rij en `42501` is een geweigerde rij: de gebruiker is geen maker (meer) (Story_017, AC3). */
function toBannerError(error: PostgrestError, status: number): AppError {
  const key = error.code === 'PGRST116' || error.code === '42501' ? 'errors.bannerDenied' : 'errors.bannerSave';
  return toSaveError(key, error, status);
}

/** De plaats van de banner: `groups.photo_url`. De database laat alleen de maker schrijven, en alleen een pad in zijn eigen map (BR-64, BR-66). */
function bannerSlot(groupId: string): PhotoSlot {
  return {
    readPath: async () => {
      const { data, error, status } = await getPhotoChangeClient().from('groups').select('photo_url').eq('id', groupId).single();
      if (error) throw toBannerError(error, status);
      return readOptionalString(data, 'photo_url');
    },
    savePath: async (path) => {
      // Met single() is het ook een fout als er geen rij gewijzigd is.
      const { error, status } = await getPhotoChangeClient().from('groups').update({ photo_url: path }).eq('id', groupId).select('id').single();
      if (error) throw toBannerError(error, status);
    },
  };
}

/**
 * Bewaart een nieuwe banner en ruimt daarna de vorige op (Story_017, AC1, AC3 en AC8).
 * Gooit een fout in de taal van de app als het mislukt, ook als de database weigert. De vorige banner blijft dan staan.
 */
export async function saveGroupBanner(groupId: string, uri: string): Promise<StoredPhoto> {
  return toStoredPhoto(await replaceStoredPhoto(bannerSlot(groupId), uri, 'errors.bannerSave'), getPhotoChangeClient());
}

/** Verwijdert de banner van een groep (Story_017, AC3 en AC8). Gooit een fout in de taal van de app als het mislukt of geweigerd wordt. */
export async function removeGroupBanner(groupId: string): Promise<void> {
  await removeStoredPhoto(bannerSlot(groupId), 'errors.bannerRemove');
}

export async function createGroup(name: string): Promise<Group> {
  const clean = name.trim();
  if (clean.length < 1 || clean.length > GROUP_NAME_MAX) {
    throw new AppError('errors.groupName', { max: GROUP_NAME_MAX });
  }

  const { data, error } = await supabase.from('groups').insert({ name: clean }).select(GROUP_COLUMNS).single();
  if (error) {
    throw new AppError('errors.groupCreate');
  }
  return toGroup(data);
}

export function normalizeInviteCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, INVITE_CODE_LENGTH);
}

/** Maakt de inhoud van de QR-code van een groep, bijvoorbeeld `BIERAPP:ABC234` (Story_006, AC1, ADR004). */
export function toGroupQrText(inviteCode: string): string {
  return `${QR_PREFIX}${inviteCode}`;
}

/**
 * Haalt de groepscode uit een gescande QR-code, of geeft undefined als de QR-code niet van Bierapp is (Story_006, AC5, BR-19).
 * Gebruik dit vóór `normalizeInviteCode`, want die maakt van elke tekst een code.
 */
export function parseGroupQrText(text: string): string | undefined {
  return GROUP_QR_PATTERN.exec(text)?.[1];
}

async function findMembershipByCode(code: string): Promise<Group | undefined> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (userId === undefined) {
    throw new AppError('errors.notLoggedIn');
  }

  const { data, error } = await supabase
    .from('groups')
    .select(`${GROUP_COLUMNS}, group_members!inner(user_id)`)
    .eq('invite_code', code)
    .eq('group_members.user_id', userId)
    .maybeSingle();
  if (error) {
    throw new AppError('errors.joinInternet');
  }
  return data ? toGroup(data) : undefined;
}

export async function joinGroupByCode(code: string): Promise<JoinGroupResult> {
  const clean = normalizeInviteCode(code);
  if (clean.length !== INVITE_CODE_LENGTH) {
    throw new AppError('errors.codeLength', { length: INVITE_CODE_LENGTH });
  }

  const existing = await findMembershipByCode(clean);
  if (existing !== undefined) {
    return { groupId: existing.id, groupName: existing.name, alreadyMember: true };
  }

  const { data, error } = await supabase.rpc('join_group_by_code', { code: clean });
  if (error) {
    if (error.code === 'P0002') {
      throw new AppError('errors.codeUnknown');
    }
    throw new AppError('errors.joinInternet');
  }
  if (typeof data !== 'string') {
    throw new AppError('errors.joinTryAgain');
  }

  const group = await getGroup(data);
  return { groupId: group.id, groupName: group.name, alreadyMember: false };
}

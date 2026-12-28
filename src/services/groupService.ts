import { AppError } from '../i18n/AppError';
import { getCurrentUserId } from './authService';
import { supabase } from './supabaseClient';
import { GROUP_COLUMNS, readNestedRow, readOptionalNumber, readOptionalString, readString, toGroup, type Row } from './rowParsers';
import type { Group, GroupWithMemberCount, JoinGroupResult } from '../types/Group';
import type { GroupMemberWithProfile } from '../types/GroupMember';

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
  if (error) {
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

import { describe, expect, it, vi } from 'vitest';
import { normalizeInviteCode, parseGroupQrText, toGroupQrText } from '../../src/services/groupService';

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
// groupService laadt ook photoService (Story_017). Deze tests gebruiken geen foto's.
vi.mock('expo-crypto', () => ({}));
vi.mock('expo-image-manipulator', () => ({}));
vi.mock('expo-image-picker', () => ({}));
vi.mock('../../src/services/supabaseClient', () => ({ supabase: {}, removeStoredSession: vi.fn() }));

describe('normalizeInviteCode', () => {
  it.each([
    ['abc234', 'ABC234'],
    ['  a-b c.2 3/4 ', 'ABC234'],
    ['ABC2345678', 'ABC234'],
    ['ab1', 'AB1'],
    ['é!?🍺', ''],
    ['', ''],
  ])('maakt van "%s" de code "%s"', (input, expected) => {
    expect(normalizeInviteCode(input)).toBe(expected);
  });
});

describe('QR-controle', () => {
  it('herkent de QR-tekst die de app zelf maakt', () => {
    expect(toGroupQrText('ABC234')).toBe('BIERAPP:ABC234');
    expect(parseGroupQrText(toGroupQrText('ABC234'))).toBe('ABC234');
  });

  it.each([
    [''],
    ['ABC234'],
    ['BIERAPP:'],
    ['BIERAPP:ABC23'],
    ['BIERAPP:ABC2345'],
    ['BIERAPP:abc234'],
    ['bierapp:ABC234'],
    ['BIERAPP:ABC-34'],
    [' BIERAPP:ABC234'],
    ['BIERAPP:ABC234 '],
    ['BIERAPP:ABC234\n'],
    ['https://voorbeeld.be/BIERAPP:ABC234'],
  ])('weigert %j', (text) => {
    expect(parseGroupQrText(text)).toBeUndefined();
  });
});

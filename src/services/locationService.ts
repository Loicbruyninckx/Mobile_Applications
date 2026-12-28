import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import { AppError } from '../i18n/AppError';
import type { LocationResult, RatingLocation } from '../types/Location';

const POSITION_TIMEOUT_MS = 10_000;
const LABEL_TIMEOUT_MS = 5_000;
const LABEL_MAX = 120;
const WEB_PERMISSION_DENIED = 1;

const OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.Balanced,
  // Anders opent Android zelf een venster als gps uit staat. De app toont dan gewoon een melding (AC5).
  mayShowUserSettingsDialog: false,
};

/** De browser gebruikt anders een oude plek uit zijn cache en wacht onbeperkt. */
const WEB_OPTIONS = { ...OPTIONS, maximumAge: 0, timeout: POSITION_TIMEOUT_MS };

/** Laat een belofte mislukken als ze te lang duurt. */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Time-out')), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Zegt of de app de locatie al mag gebruiken, zonder iets te vragen (Story_005, AC1).
 * Kan een browser dat niet zeggen, dan is het antwoord nee en toont het formulier eerst de uitleg.
 */
export async function hasLocationPermission(): Promise<boolean> {
  try {
    return (await Location.getForegroundPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * Zoekt de naam van de stad of gemeente bij een plek (Story_005, AC7, BR-17).
 * Geeft undefined als dat niet lukt. Op web is dat altijd zo, want daar heeft expo-location geen plaatsnaamdienst.
 */
async function findLabel(latitude: number, longitude: number): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  try {
    const [address] = await withTimeout(Location.reverseGeocodeAsync({ latitude, longitude }), LABEL_TIMEOUT_MS);
    const name = address?.city || address?.district || address?.subregion;
    return name?.trim().slice(0, LABEL_MAX) || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Haalt de plek op. Op web vraagt de browser daarbij zelf toestemming en bewaakt hij de time-out,
 * zodat de tijd om te antwoorden niet meetelt.
 */
function getPosition(): Promise<Location.LocationObject> {
  return Platform.OS === 'web'
    ? Location.getCurrentPositionAsync(WEB_OPTIONS)
    : withTimeout(Location.getCurrentPositionAsync(OPTIONS), POSITION_TIMEOUT_MS);
}

/** Herkent de fout die een browser geeft als de gebruiker de locatie weigert. */
function isWebDenial(error: unknown): boolean {
  return (
    Platform.OS === 'web' &&
    typeof error === 'object' &&
    !!error &&
    'code' in error &&
    error.code === WEB_PERMISSION_DENIED
  );
}

/**
 * Vraagt toestemming als dat nog nodig is en haalt één keer de locatie op, met gemiddelde nauwkeurigheid (Story_005, BR-13).
 * Gooit nooit een fout: bij weigering, gps uit of een time-out post de gebruiker zonder locatie (AC5, AF-06).
 */
export async function requestLocation(): Promise<LocationResult> {
  try {
    if (Platform.OS !== 'web' && !(await Location.requestForegroundPermissionsAsync()).granted) {
      return { kind: 'denied' };
    }
    const { latitude, longitude } = (await getPosition()).coords;
    return { kind: 'found', location: { latitude, longitude, label: await findLabel(latitude, longitude) } };
  } catch (e) {
    return { kind: isWebDenial(e) ? 'denied' : 'unavailable' };
  }
}

/** Opent de plek in de kaartapp, of in de browser als er geen kaartapp is (Story_005, AC6 en AC7). */
export async function openInMap({ latitude, longitude }: RatingLocation): Promise<void> {
  try {
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`);
  } catch {
    throw new AppError('errors.mapOpen');
  }
}

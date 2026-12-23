import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';

/** Zo lang wacht de app hoogstens op de lettertypes. */
const MAX_WAIT_MS = 5000;

/**
 * Laadt Inter, Space Grotesk en de iconen, en zegt wanneer de app getoond mag worden (Story_002).
 *
 * Android tekent tekst niet opnieuw als een lettertype later binnenkomt, dus daar wacht de app.
 * Mislukt het laden of duurt het langer dan `MAX_WAIT_MS`, dan start de app toch, met het
 * standaardlettertype. Op web wacht de app niet: de browser past de tekst zelf aan.
 *
 * @returns `true` zodra de app getoond mag worden.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    ...Ionicons.font,
  });
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  return Platform.OS === 'web' || loaded || error !== null || timedOut;
}

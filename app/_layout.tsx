import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Screen } from '../src/components/primitives/Screen';
import { Spinner } from '../src/components/primitives/Spinner';
import { useAppFonts } from '../src/hooks/useAppFonts';
import { useAuthStore } from '../src/state/useAuthStore';
import { colors } from '../src/theme/colors';

/** Basis van de app: herstelt de sessie en toont een laadscherm tot de lettertypes klaar zijn (Story_001, Story_002). */
export default function RootLayout() {
  const init = useAuthStore((state) => state.init);
  const fontsReady = useAppFonts();

  useEffect(() => {
    init();
  }, [init]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {fontsReady ? (
        <Slot />
      ) : (
        <Screen padding="lg" safeAreaBottom>
          <Spinner color={colors.accent} />
        </Screen>
      )}
    </SafeAreaProvider>
  );
}

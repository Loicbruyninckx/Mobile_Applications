import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../src/components/primitives/Screen';
import { Spinner } from '../src/components/primitives/Spinner';
import { Stack } from '../src/components/primitives/Stack';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { DisplayModeProvider } from '../src/hooks/DisplayModeProvider';
import { LanguageProvider } from '../src/hooks/LanguageProvider';
import { useAppFonts } from '../src/hooks/useAppFonts';
import { NetworkProvider, useNetwork } from '../src/hooks/useNetwork';
import { useAuthStore } from '../src/state/useAuthStore';
import { useColors, useDisplayMode } from '../src/hooks/useTheme';

/**
 * Toont elk scherm, met de offline balk erboven als er geen internet is (Story_007, AC1).
 * De balk houdt dan zelf de statusbalk vrij. De schermen krijgen bovenaan 0, anders staat die ruimte er dubbel (Story_002, AC2).
 * De opbouw blijft altijd gelijk, zodat een ingevuld formulier niet verdwijnt als de balk komt of gaat (AC4).
 */
function ScreensWithBanner() {
  const { isOffline } = useNetwork();
  const insets = useSafeAreaInsets();

  return (
    <Stack flex={1}>
      {isOffline && <OfflineBanner topInset={insets.top} />}
      <SafeAreaInsetsContext.Provider value={isOffline ? { ...insets, top: 0 } : insets}>
        <Stack flex={1}>
          <Slot />
        </Stack>
      </SafeAreaInsetsContext.Provider>
    </Stack>
  );
}

/**
 * Herstelt de sessie en toont een laadscherm tot de lettertypes klaar zijn (Story_001, Story_002).
 * De iconen van de statusbalk zijn donker op een witte achtergrond (Story_014, AC2).
 */
function App() {
  const colors = useColors();
  const { mode } = useDisplayMode();
  const init = useAuthStore((state) => state.init);
  const fontsReady = useAppFonts();

  useEffect(() => {
    init();
  }, [init]);

  return (
    <SafeAreaProvider>
      <StatusBar style={mode === 'black-on-white' ? 'dark' : 'light'} />
      {fontsReady ? (
        <NetworkProvider>
          <ScreensWithBanner />
        </NetworkProvider>
      ) : (
        <Screen padding="lg" safeAreaBottom>
          <Spinner color={colors.accent} />
        </Screen>
      )}
    </SafeAreaProvider>
  );
}

/** Basis van de app. De weergave en de taal gelden voor alles, ook voor het laadscherm en login (Story_014, Story_015). */
export default function RootLayout() {
  return (
    <DisplayModeProvider>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </DisplayModeProvider>
  );
}

import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useColors, useDisplayMode } from '../../src/hooks/useTheme';
import { Card } from '../../src/components/primitives/Card';
import { RadioGroup, type RadioOption } from '../../src/components/primitives/RadioGroup';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import type { DisplayMode } from '../../src/theme/colors';

const DISPLAY_OPTIONS: RadioOption<DisplayMode>[] = [
  { value: 'normal', label: 'Normaal', testID: 'display-normal' },
  { value: 'black-on-white', label: 'Zwart op wit', testID: 'display-black-on-white' },
  { value: 'white-on-black', label: 'Wit op zwart', testID: 'display-white-on-black' },
];

/** Terug naar Profiel. Zonder dit gaat de Android-terugknop bij tabs naar Home (Story_014, AC1). */
function goBack() {
  router.navigate('/profiel');
}

/** Laat de Android-terugknop hetzelfde doen als de pijl. Op web doet dit niets. */
function handleAndroidBack() {
  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    goBack();
    return true;
  });
  return () => subscription.remove();
}

/** Kiest hoe de app eruitziet. De keuze gaat meteen in en blijft op het toestel staan, dus er is geen knop "Opslaan" (Story_014). */
export default function InstellingenScreen() {
  const colors = useColors();
  const { mode, setMode } = useDisplayMode();

  useFocusEffect(useCallback(handleAndroidBack, []));

  return (
    <Screen padding="lg" testID="settings-screen">
      <Stack gap="lg">
        <ScreenHeader title="Instellingen" onButtonPress={goBack} buttonLabel="Terug" buttonIcon="chevron-back" testID="settings-back" />
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">Weergave</Text>
            <RadioGroup label="Weergave" options={DISPLAY_OPTIONS} value={mode} onChange={setMode} />
            <Text size="sm" color={colors.textSecondary}>
              De zwart-witte weergaven zijn er voor wie slecht ziet. Foto's blijven in kleur.
            </Text>
          </Stack>
        </Card>
        <Text size="sm" color={colors.textSecondary}>Je keuze blijft bewaard op dit toestel, ook als je uitlogt.</Text>
      </Stack>
    </Screen>
  );
}

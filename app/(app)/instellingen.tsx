import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import type { TranslationKey } from '../../src/i18n';
import { useLanguage } from '../../src/hooks/useLanguage';
import { useColors, useDisplayMode } from '../../src/hooks/useTheme';
import { Card } from '../../src/components/primitives/Card';
import { RadioGroup } from '../../src/components/primitives/RadioGroup';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { languageOptions } from '../../src/components/LanguagePicker';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import type { DisplayMode } from '../../src/theme/colors';

/** Per weergave de sleutel van de naam (Story_014). */
const DISPLAY_OPTIONS: { value: DisplayMode; label: TranslationKey }[] = [
  { value: 'normal', label: 'settings.normal' },
  { value: 'black-on-white', label: 'settings.blackOnWhite' },
  { value: 'white-on-black', label: 'settings.whiteOnBlack' },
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

/** Kiest de weergave en de taal. Een keuze gaat meteen in en blijft op het toestel staan, dus er is geen knop "Opslaan" (Story_014, Story_015). */
export default function InstellingenScreen() {
  const colors = useColors();
  const { mode, setMode } = useDisplayMode();
  const { language, setLanguage, t } = useLanguage();
  const displayOptions = DISPLAY_OPTIONS.map(({ value, label }) => ({ value, label: t(label), testID: `display-${value}` }));

  useFocusEffect(useCallback(handleAndroidBack, []));

  return (
    <Screen padding="lg" testID="settings-screen">
      <Stack gap="lg">
        <ScreenHeader title={t('settings.title')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="settings-back" />
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('settings.display')}</Text>
            <RadioGroup label={t('settings.display')} options={displayOptions} value={mode} onChange={setMode} />
            <Text size="sm" color={colors.textSecondary}>
              {t('settings.displayInfo')}
            </Text>
          </Stack>
        </Card>
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('settings.language')}</Text>
            <RadioGroup
              label={t('settings.language')}
              options={languageOptions('settings-language')}
              value={language}
              onChange={setLanguage}
            />
          </Stack>
        </Card>
        <Text size="sm" color={colors.textSecondary}>{t('settings.saved')}</Text>
      </Stack>
    </Screen>
  );
}

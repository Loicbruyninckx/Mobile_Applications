import { router } from 'expo-router';
import type { TranslationKey } from '../../src/i18n';
import { useGoBack } from '../../src/hooks/useGoBack';
import { useLanguage } from '../../src/hooks/useLanguage';
import { useColors, useDisplayMode } from '../../src/hooks/useTheme';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useProfileCardStore, type ProfileCard } from '../../src/state/useProfileCardStore';
import { Card } from '../../src/components/primitives/Card';
import { Divider } from '../../src/components/primitives/Divider';
import { RadioGroup } from '../../src/components/primitives/RadioGroup';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { languageOptions } from '../../src/components/LanguagePicker';
import { MenuRow } from '../../src/components/MenuRow';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import type { DisplayMode } from '../../src/theme/colors';

/** Per weergave de sleutel van de naam (Story_014). */
const DISPLAY_OPTIONS: { value: DisplayMode; label: TranslationKey }[] = [
  { value: 'normal', label: 'settings.normal' },
  { value: 'black-on-white', label: 'settings.blackOnWhite' },
  { value: 'white-on-black', label: 'settings.whiteOnBlack' },
];

/** Opent Profiel met de juiste kaart al open. Zo is er maar één formulier (Story_027, AC4). */
function openProfile(card: ProfileCard) {
  useProfileCardStore.getState().request(card);
  router.navigate('/profiel');
}

/**
 * Wijzigt je naam en profielfoto (Story_027), de weergave en de taal (Story_014, Story_015).
 * De weergave en de taal gaan meteen in en blijven op het toestel staan, dus er is geen knop "Opslaan".
 */
export default function InstellingenScreen() {
  const goBack = useGoBack();
  const colors = useColors();
  const hasPhoto = useAuthStore((state) => state.user?.avatar.path !== undefined);
  const { mode, setMode } = useDisplayMode();
  const { language, setLanguage, t } = useLanguage();
  const displayOptions = DISPLAY_OPTIONS.map(({ value, label }) => ({ value, label: t(label), testID: `display-${value}` }));

  return (
    <Screen padding="lg" testID="settings-screen">
      <Stack gap="lg">
        <ScreenHeader title={t('settings.title')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="settings-back" />
        <Card>
          <Stack>
            <Stack padding="lg">
              <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('tabs.profile')}</Text>
            </Stack>
            <MenuRow label={t('profile.changeUsername')} onPress={() => openProfile('username')} testID="settings-username" />
            <Divider />
            <MenuRow label={hasPhoto ? t('profile.photoChange') : t('profile.photoAdd')} onPress={() => openProfile('photo')} testID="settings-photo" />
          </Stack>
        </Card>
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
        <Card>
          <MenuRow label={t('settings.intro')} onPress={() => router.navigate({ pathname: '/uitleg', params: { from: 'instellingen' } })} testID="settings-intro" />
        </Card>
      </Stack>
    </Screen>
  );
}

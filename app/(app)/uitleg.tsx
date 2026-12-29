import { useLocalSearchParams } from 'expo-router';
import type { TranslationKey } from '../../src/i18n';
import { useGoBack } from '../../src/hooks/useGoBack';
import { useMarkIntroSeen } from '../../src/hooks/useIntro';
import { useLanguage } from '../../src/hooks/useLanguage';
import { useColors } from '../../src/hooks/useTheme';
import { Card } from '../../src/components/primitives/Card';
import { Icon, type IconName } from '../../src/components/primitives/Icon';
import { Row } from '../../src/components/primitives/Row';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { BulletList } from '../../src/components/BulletList';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { StyledButton } from '../../src/components/StyledButton';

/** Noem alleen wat echt in de app zit (Story_026, AC5). */
const ACTIONS: TranslationKey[] = ['intro.do1', 'intro.do2', 'intro.do3', 'intro.do4'];

const SYMBOLS: { icon: IconName; text: TranslationKey }[] = [
  { icon: 'star', text: 'intro.star' },
  { icon: 'heart', text: 'intro.heart' },
  { icon: 'add', text: 'intro.add' },
  { icon: 'location-outline', text: 'intro.location' },
  { icon: 'people-outline', text: 'intro.groups' },
  { icon: 'settings-outline', text: 'intro.settings' },
];

/** Een bezoek via Instellingen begint bovenaan, ook als de eerste keer tot onderaan gescrold was. */
export default function UitlegScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  return <Intro key={from ?? ''} isFirstTime={from === undefined} />;
}

/** Een korte uitleg van de app en de symbolen: vanzelf bij de eerste keer inloggen, en later via Instellingen (Story_026, AC1 en AC4). */
function Intro({ isFirstTime }: { isFirstTime: boolean }) {
  const { t } = useLanguage();
  const colors = useColors();
  const close = useGoBack();
  useMarkIntroSeen(isFirstTime);

  return (
    <Screen padding="lg" safeAreaBottom testID="intro-screen">
      <Stack gap="lg">
        {isFirstTime ? (
          <Row justify="flex-end">
            <StyledButton label={t('intro.skip')} variant="secondary" onPress={close} testID="intro-skip" />
          </Row>
        ) : (
          <ScreenHeader title={t('settings.intro')} onButtonPress={close} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="intro-back" />
        )}
        <Stack gap="sm">
          <Text size="xl" weight="bold" accessibilityRole="header">{t('intro.title')}</Text>
          <Text color={colors.textSecondary}>{t('intro.text')}</Text>
        </Stack>
        <Card>
          <Stack gap="md" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('intro.doTitle')}</Text>
            <BulletList items={ACTIONS.map((key) => t(key))} />
          </Stack>
        </Card>
        <Card>
          <Stack gap="md" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('intro.symbolsTitle')}</Text>
            {SYMBOLS.map(({ icon, text }) => (
              <Row key={icon} gap="md">
                <Icon name={icon} size={24} color={colors.accent} />
                <Stack flex={1}>
                  <Text>{t(text)}</Text>
                </Stack>
              </Row>
            ))}
          </Stack>
        </Card>
        <StyledButton label={isFirstTime ? t('intro.done') : t('common.close')} onPress={close} testID="intro-done" />
      </Stack>
    </Screen>
  );
}

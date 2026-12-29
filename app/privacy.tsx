import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { formatLocalDate, type TranslationKey } from '../src/i18n';
import { useLanguage } from '../src/hooks/useLanguage';
import { useAuthStore } from '../src/state/useAuthStore';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { BulletList } from '../src/components/BulletList';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useColors } from '../src/hooks/useTheme';

interface PrivacySection {
  title: TranslationKey;
  paragraphs?: TranslationKey[];
  bullets?: TranslationKey[];
}

/** 29 december 2026. Pas deze datum aan als de tekst inhoudelijk verandert (Story_013, BR-45). De maanden tellen vanaf 0. */
const VERSION_DATE = new Date(2026, 11, 29);

const CONTACT_EMAIL = 'loic.bruyninckx@gmail.com';

/**
 * De volgorde van de verklaring. De tekst zelf staat in `src/i18n`, in elke taal met dezelfde betekenis (Story_015, BR-56).
 * Pas ze in de drie talen aan als de app iets anders met gegevens doet: elke zin moet kloppen (Story_010, AC5).
 * De bron per onderwerp staat in `development-summary.md` bij Story_013.
 */
const SECTIONS: PrivacySection[] = [
  {
    title: 'privacy.short.title',
    paragraphs: ['privacy.short.text'],
  },
  {
    title: 'privacy.consent.title',
    paragraphs: ['privacy.consent.text'],
  },
  {
    title: 'privacy.data.title',
    bullets: [
      'privacy.data.login',
      'privacy.data.username',
      'privacy.data.ratings',
      'privacy.data.likes',
      'privacy.data.photos',
      'privacy.data.profilePhoto',
      'privacy.data.banner',
      'privacy.data.location',
      'privacy.data.groups',
      'privacy.data.beers',
      'privacy.data.intro',
    ],
  },
  {
    title: 'privacy.who.title',
    bullets: [
      'privacy.who.email',
      'privacy.who.username',
      'privacy.who.profilePhoto',
      'privacy.who.banner',
      'privacy.who.taken',
      'privacy.who.ratings',
      'privacy.who.newMembers',
      'privacy.who.likes',
      'privacy.who.beers',
      'privacy.who.photoLink',
    ],
  },
  {
    title: 'privacy.name.title',
    paragraphs: ['privacy.name.text'],
  },
  {
    title: 'privacy.location.title',
    paragraphs: ['privacy.location.text'],
  },
  {
    title: 'privacy.camera.title',
    paragraphs: [
      'privacy.camera.use',
      'privacy.camera.google',
      'privacy.camera.code',
    ],
  },
  {
    title: 'privacy.where.title',
    paragraphs: [
      'privacy.where.supabase',
      'privacy.where.vercel',
      'privacy.where.places',
    ],
  },
  {
    title: 'privacy.device.title',
    bullets: [
      'privacy.device.login',
      'privacy.device.display',
      'privacy.device.language',
      'privacy.device.files',
      'privacy.device.photos',
    ],
  },
  {
    title: 'privacy.howLong.title',
    paragraphs: [
      'privacy.howLong.text',
      'privacy.howLong.technical',
    ],
  },
  {
    title: 'privacy.deleteAll.title',
    paragraphs: [
      'privacy.deleteAll.how',
      'privacy.deleteAll.stays',
    ],
  },
  {
    title: 'privacy.questions.title',
    paragraphs: ['privacy.questions.text'],
  },
];

/**
 * De privacyverklaring (Story_010, BR-36 tot BR-38), met een versiedatum (Story_013, AC4).
 * Staat buiten `(app)`, zodat ze ook zonder account te lezen is. Werkt ook zonder internet.
 */
export default function PrivacyScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  /**
   * Gaat terug: ingelogd altijd naar Profiel, anders naar registreren (Story_010, AC1 en AC2).
   * Gewoon teruggaan volstaat niet als je ingelogd bent: de tabs worden opnieuw opgebouwd en beginnen dan bij Home.
   * Is er geen vorig scherm, zoals bij een rechtstreekse link op web, dan volgt login.
   */
  const goBack = useCallback(() => {
    if (isAuthenticated) {
      router.dismissTo('/profiel');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/login');
    }
  }, [isAuthenticated]);

  // De terugknop van Android doet hetzelfde als de pijl.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  return (
    <Screen padding="lg" safeAreaBottom testID="privacy-screen">
      <Stack gap="lg">
        <ScreenHeader title={t('privacy.header')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="privacy-back" />
        <Stack>
          <Text size="xl" weight="bold" accessibilityRole="header">{t('privacy.title')}</Text>
          <Text color={colors.textSecondary} testID="privacy-version">{t('privacy.version', { date: formatLocalDate(VERSION_DATE, 'long') })}</Text>
        </Stack>
        {SECTIONS.map(({ title, paragraphs = [], bullets = [] }) => (
          <Stack key={title} gap="sm">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t(title)}</Text>
            {paragraphs.map((paragraph) => (
              <Text key={paragraph}>{t(paragraph, { email: CONTACT_EMAIL })}</Text>
            ))}
            {bullets.length > 0 && <BulletList items={bullets.map((bullet) => t(bullet))} />}
          </Stack>
        ))}
      </Stack>
    </Screen>
  );
}

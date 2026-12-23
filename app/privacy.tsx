import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuthStore } from '../src/state/useAuthStore';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { BulletList } from '../src/components/BulletList';
import { ScreenHeader } from '../src/components/ScreenHeader';

interface PrivacySection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

/** De tekst van de verklaring. Pas ze aan als de app iets anders met gegevens doet: elke zin moet kloppen (Story_010, AC5). */
const SECTIONS: PrivacySection[] = [
  {
    title: 'Kort',
    paragraphs: [
      'Bierapp is een schoolproject. We gebruiken je gegevens alleen om de app te laten werken. We verkopen niets en tonen geen reclame.',
    ],
  },
  {
    title: 'Welke gegevens we bewaren',
    bullets: [
      'Je e-mailadres en wachtwoord, om in te loggen. Van je wachtwoord bewaart Supabase alleen een onleesbare code.',
      'Je gebruikersnaam.',
      'Je ratings: bier, score, review, café en datum.',
      'Je foto\'s, als je die toevoegt. Verborgen locatiegegevens in het fotobestand bewaren we niet.',
      'Je locatie, als je die bij een foto deelt. Met je toestemming halen we ze per foto één keer op, nooit op de achtergrond.',
      'Je groepen en wanneer je lid werd.',
    ],
  },
  {
    title: 'Wie ziet wat',
    bullets: [
      'Je e-mailadres zien andere gebruikers niet.',
      'Je gebruikersnaam zien de leden van je groepen.',
      'Een rating, met foto en locatie, zie jij en zien de groepen die je kiest. Kies je geen groep, dan ziet geen andere gebruiker ze.',
      'Wie later lid wordt van een groep, ziet ook oudere ratings van die groep.',
      'Een link naar een foto werkt hoogstens 1 uur.',
    ],
  },
  {
    title: 'Camera',
    paragraphs: [
      'We gebruiken je camera alleen om een foto te maken of een QR-code te scannen. Bij het scannen bewaren we geen beeld.',
    ],
  },
  {
    title: 'Waar je gegevens staan',
    paragraphs: [
      'Supabase verwerkt en bewaart je gegevens voor ons, in Frankfurt, Duitsland (EU). Je login staat ook op je toestel, tot je uitlogt of je account verwijdert.',
      'Op Android zoekt de plaatsnaamdienst van je toestel een plaatsnaam bij je locatie. Die krijgt dan je coördinaten. Tik je op "Open in kaart", dan krijgt Google Maps de plek.',
    ],
  },
  {
    title: 'Hoe lang we ze bewaren',
    paragraphs: [
      'Tot je je account verwijdert. Een locatie kan je weghalen vóór je de rating post. Daarna verdwijnt ze alleen als je je account verwijdert.',
    ],
  },
  {
    title: 'Alles verwijderen',
    paragraphs: [
      'Ga naar Profiel, tik op "Account verwijderen" en typ VERWIJDER. Je account, ratings, foto\'s en locaties verdwijnen dan. Groepen met andere leden blijven bestaan. Bieren en cafés die je toevoegde, blijven ook bestaan, zonder je naam.',
    ],
  },
  {
    title: 'Vragen?',
    paragraphs: ['Mail naar loic.bruyninckx@gmail.com.'],
  },
];

/**
 * De privacyverklaring (Story_010, BR-36 tot BR-38).
 * Staat buiten `(app)`, zodat ze ook zonder account te lezen is. Werkt ook zonder internet.
 */
export default function PrivacyScreen() {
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
        <ScreenHeader title="Privacy" onButtonPress={goBack} buttonLabel="Terug" buttonIcon="chevron-back" testID="privacy-back" />
        <Text size="xl" weight="bold" accessibilityRole="header">Privacyverklaring</Text>
        {SECTIONS.map(({ title, paragraphs = [], bullets = [] }) => (
          <Stack key={title} gap="sm">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{title}</Text>
            {paragraphs.map((paragraph) => (
              <Text key={paragraph}>{paragraph}</Text>
            ))}
            {bullets.length > 0 && <BulletList items={bullets} />}
          </Stack>
        ))}
      </Stack>
    </Screen>
  );
}

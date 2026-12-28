import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuthStore } from '../src/state/useAuthStore';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { BulletList } from '../src/components/BulletList';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useColors } from '../src/hooks/useTheme';

interface PrivacySection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

/** Pas deze datum aan als de tekst inhoudelijk verandert (Story_013, BR-45). */
const VERSION_DATE = '28 december 2026';

/**
 * De tekst van de verklaring. Pas ze aan als de app iets anders met gegevens doet: elke zin moet kloppen (Story_010, AC5).
 * De bron per onderwerp staat in `development-summary.md` bij Story_013.
 */
const SECTIONS: PrivacySection[] = [
  {
    title: 'Kort',
    paragraphs: [
      'Bierapp is een schoolproject. We gebruiken je gegevens alleen om de app te laten werken. We verkopen niets en tonen geen reclame.',
    ],
  },
  {
    title: 'Je akkoord',
    paragraphs: [
      'Bij het registreren vink je aan dat je akkoord gaat met deze verklaring. De aanmaakdatum van je account geldt als datum van je akkoord. We bewaren daarvoor geen aparte datum. Maakte je je account in een oudere versie van de app, dan heb je dit vakje niet gezien.',
    ],
  },
  {
    title: 'Welke gegevens we bewaren',
    bullets: [
      'Je e-mailadres en wachtwoord, om in te loggen. Van je wachtwoord bewaart Supabase alleen een onleesbare code.',
      'Je gebruikersnaam en de aanmaakdatum van je account.',
      'Je ratings: bier, score, review, café, datum en de groepen waarmee je ze deelt.',
      'Je foto\'s, als je die toevoegt. Verborgen locatiegegevens in het fotobestand bewaren we niet.',
      'Je locatie, als je die bij een foto deelt: de coördinaten en soms een plaatsnaam. Met je toestemming halen we ze per foto één keer op, nooit op de achtergrond.',
      'Je groepen, wanneer je lid werd en welke groepen je maakte.',
      'Bieren en cafés die je toevoegt, en welk account ze toevoegde.',
    ],
  },
  {
    title: 'Wie ziet wat',
    bullets: [
      'Je e-mailadres zien andere gebruikers niet.',
      'Je gebruikersnaam zien de leden van je groepen. Ze zien ook wanneer je lid werd en of je de groep maakte.',
      'Iedereen kan nagaan of een gebruikersnaam of e-mailadres al gebruikt wordt. Je andere gegevens komen daar niet bij.',
      'Een rating, met foto en locatie, zie jij en zien de groepen waarmee je ze deelt. Bij het posten staan al je groepen standaard aan. Zet je ze allemaal uit, dan ziet geen andere gebruiker ze.',
      'Wie later lid wordt van een groep, ziet ook oudere ratings van die groep.',
      'Bieren en cafés die je toevoegt, kan elke gebruiker vinden. De app toont niet wie ze toevoegde.',
      'Een link naar een foto werkt hoogstens 1 uur.',
    ],
  },
  {
    title: 'Je naam wijzigen',
    paragraphs: [
      'Je kan je gebruikersnaam wijzigen op Profiel. Je groepen zien dan de nieuwe naam, ook bij je oudere ratings.',
    ],
  },
  {
    title: 'Locatie bij een foto',
    paragraphs: [
      'Gaf je de app al toegang tot je locatie, dan haalt ze die vanzelf op als je een foto kiest. Je ziet dat onder de foto en kan de locatie weghalen vóór je post.',
    ],
  },
  {
    title: 'Camera en QR-code',
    paragraphs: [
      'We gebruiken je camera alleen om een foto te maken of een QR-code te scannen. Bij het scannen bewaren we geen beeld.',
      'Op Android leest software van Google (ML Kit) de QR-code, op je toestel zelf. Het beeld gaat niet naar Google. Google krijgt wel technische gegevens, zoals je soort toestel en hoe goed het scannen werkt.',
      'De QR-code van een groep bevat alleen de groepscode, geen namen. Wie de code heeft, kan lid worden. De code vervalt niet.',
    ],
  },
  {
    title: 'Waar je gegevens staan',
    paragraphs: [
      'Supabase verwerkt je gegevens voor ons. De database staat in Frankfurt, Duitsland (EU).',
      'De webversie staat bij Vercel. Supabase en Vercel kunnen technische gegevens verwerken, zoals je IP-adres en je soort toestel of browser. Vercel kan dat ook in de Verenigde Staten doen.',
      'Op Android zoekt de plaatsnaamdienst van je toestel een plaatsnaam bij je locatie. Die krijgt dan je coördinaten. Tikt iemand die je rating ziet op "Open in kaart", dan krijgt Google Maps de plek.',
    ],
  },
  {
    title: 'Wat op je toestel staat',
    bullets: [
      'Je login, met je e-mailadres en gebruikersnaam, tot je uitlogt of je account verwijdert. Op Android staat ze versleuteld, op web in je browser.',
      'De weergave die je kiest bij Instellingen. Die blijft op je toestel staan, ook als je uitlogt of je account verwijdert.',
      'De webversie bewaart bestanden van de app zelf in je browser, zodat ze ook zonder internet opent. Je ratings, foto\'s en locaties zitten daar niet bij.',
      'Je toestel of browser kan kopieën van foto\'s tijdelijk bewaren. De app wist die niet zelf. Dat kan jij doen in de instellingen van je toestel of browser.',
    ],
  },
  {
    title: 'Hoe lang we ze bewaren',
    paragraphs: [
      'Tot je je account verwijdert. Wat dan blijft bestaan, lees je onder "Alles verwijderen". Een locatie kan je weghalen vóór je de rating post. Daarna verdwijnt ze alleen als je je account verwijdert. Dat geldt ook voor je ratings en foto\'s.',
      'Voor technische gegevens bij Supabase en Vercel kunnen andere termijnen gelden.',
    ],
  },
  {
    title: 'Alles verwijderen',
    paragraphs: [
      'Ga naar Profiel, tik op "Account verwijderen" en typ VERWIJDER. Je account, ratings, foto\'s en locaties verdwijnen dan. Groepen waar je alleen in zit, verdwijnen ook.',
      'Groepen met andere leden blijven bestaan. Was jij de maker, dan wordt het lid dat er het langst in zit de nieuwe maker. Bieren en cafés die je toevoegde, blijven ook bestaan, zonder je naam.',
    ],
  },
  {
    title: 'Vragen?',
    paragraphs: ['Mail naar loic.bruyninckx@gmail.com.'],
  },
];

/**
 * De privacyverklaring (Story_010, BR-36 tot BR-38), met een versiedatum (Story_013, AC4).
 * Staat buiten `(app)`, zodat ze ook zonder account te lezen is. Werkt ook zonder internet.
 */
export default function PrivacyScreen() {
  const colors = useColors();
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
        <Stack>
          <Text size="xl" weight="bold" accessibilityRole="header">Privacyverklaring</Text>
          <Text color={colors.textSecondary} testID="privacy-version">Versie van {VERSION_DATE}</Text>
        </Stack>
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

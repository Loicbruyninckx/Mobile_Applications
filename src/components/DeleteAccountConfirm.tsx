import { useState } from 'react';
import { useColors } from '../hooks/useTheme';
import { BulletList } from './BulletList';
import { Card } from './primitives/Card';
import { ErrorText } from './primitives/ErrorText';
import { InputField } from './primitives/InputField';
import { Screen } from './primitives/Screen';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

const CONFIRM_WORD = 'VERWIJDER';

const DISAPPEARS = [
  'Je account, e-mailadres en gebruikersnaam',
  'Al je ratings, met reviews, foto\'s en locaties',
  'Je plaats in je groepen',
  'Groepen waar je alleen in zit',
];

const REMAINS = [
  'Groepen met andere leden. Was jij de maker, dan wordt het lid dat er het langst in zit de nieuwe maker.',
  'Bieren en cafés die je toevoegde, zonder je naam',
];

interface DeleteAccountConfirmProps {
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
  error?: string;
}

/**
 * Vraagt bevestiging voor het verwijderen van het account (Story_009, AC1 en AC2, BR-30).
 * Vervangt de hele inhoud van Profiel. De rode knop werkt pas als er precies VERWIJDER staat.
 * Spaties ervoor of erachter tellen niet mee, want sommige toetsenborden zetten die zelf (review N28).
 * Het scherm verwijdert zelf niets: dat doet `onConfirm`. Bij een fout blijft het woord staan, zodat opnieuw proberen één tik is.
 */
export function DeleteAccountConfirm({ onConfirm, onCancel, isDeleting, error }: DeleteAccountConfirmProps) {
  const colors = useColors();
  const [typedWord, setTypedWord] = useState('');

  return (
    <Screen padding="lg" testID="delete-account-screen">
      <Stack gap="lg">
        <Stack gap="sm">
          <Text size="xl" weight="bold" color={colors.error} accessibilityRole="header" focusOnMount>
            Account verwijderen?
          </Text>
          <Text>Dit is definitief. Je kan je account niet herstellen.</Text>
        </Stack>
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">Dit verdwijnt</Text>
            <BulletList items={DISAPPEARS} />
          </Stack>
        </Card>
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">Dit blijft</Text>
            <BulletList items={REMAINS} />
          </Stack>
        </Card>
        <InputField
          label={`Typ ${CONFIRM_WORD} om te bevestigen`}
          value={typedWord}
          onChangeText={setTypedWord}
          autoCapitalize="characters"
          testID="delete-confirm-input"
        />
        {error !== undefined && <ErrorText testID="delete-error">{error}</ErrorText>}
        {isDeleting && <Text announce testID="delete-busy">Je account wordt verwijderd. Sluit de app niet.</Text>}
        <StyledButton
          label="Verwijder mijn account"
          variant="danger"
          onPress={onConfirm}
          disabled={typedWord.trim() !== CONFIRM_WORD}
          isLoading={isDeleting}
          testID="delete-confirm-button"
        />
        {!isDeleting && <StyledButton label="Annuleren" variant="secondary" onPress={onCancel} testID="delete-cancel" />}
      </Stack>
    </Screen>
  );
}

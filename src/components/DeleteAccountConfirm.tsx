import { useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { useColors } from '../hooks/useTheme';
import { BulletList } from './BulletList';
import { Card } from './primitives/Card';
import { ErrorText } from './primitives/ErrorText';
import { InputField } from './primitives/InputField';
import { Screen } from './primitives/Screen';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

const DISAPPEARS = ['delete.goesAccount', 'delete.goesRatings', 'delete.goesLikes', 'delete.goesPlace', 'delete.goesGroups'] as const;

const REMAINS = ['delete.staysGroups', 'delete.staysBeers'] as const;

interface DeleteAccountConfirmProps {
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
  error?: string;
}

/**
 * Vraagt bevestiging voor het verwijderen van het account (Story_009, AC1 en AC2, BR-30).
 * Vervangt de hele inhoud van Profiel. De rode knop werkt pas als er precies het woord uit de uitleg staat.
 * Dat is VERWIJDER, SUPPRIMER of DELETE, volgens de taal van de app (Story_015, BR-58).
 * Spaties ervoor of erachter tellen niet mee, want sommige toetsenborden zetten die zelf (review N28).
 * Het scherm verwijdert zelf niets: dat doet `onConfirm`. Bij een fout blijft het woord staan, zodat opnieuw proberen één tik is.
 */
export function DeleteAccountConfirm({ onConfirm, onCancel, isDeleting, error }: DeleteAccountConfirmProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const [typedWord, setTypedWord] = useState('');

  return (
    <Screen padding="lg" testID="delete-account-screen">
      <Stack gap="lg">
        <Stack gap="sm">
          <Text size="xl" weight="bold" color={colors.error} accessibilityRole="header" focusOnMount>
            {t('delete.title')}
          </Text>
          <Text>{t('delete.warning')}</Text>
        </Stack>
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('delete.goesTitle')}</Text>
            <BulletList items={DISAPPEARS.map((key) => t(key))} />
          </Stack>
        </Card>
        <Card>
          <Stack gap="sm" padding="lg">
            <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('delete.staysTitle')}</Text>
            <BulletList items={REMAINS.map((key) => t(key))} />
          </Stack>
        </Card>
        <InputField
          label={t('delete.typeWord')}
          value={typedWord}
          onChangeText={setTypedWord}
          autoCapitalize="characters"
          testID="delete-confirm-input"
        />
        {error !== undefined && <ErrorText testID="delete-error">{error}</ErrorText>}
        {isDeleting && <Text announce testID="delete-busy">{t('delete.busy')}</Text>}
        <StyledButton
          label={t('delete.confirm')}
          variant="danger"
          onPress={onConfirm}
          disabled={typedWord.trim() !== t('delete.word')}
          isLoading={isDeleting}
          testID="delete-confirm-button"
        />
        {!isDeleting && <StyledButton label={t('common.cancel')} variant="secondary" onPress={onCancel} testID="delete-cancel" />}
      </Stack>
    </Screen>
  );
}

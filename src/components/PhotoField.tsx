import { useLanguage } from '../hooks/useLanguage';
import { useColors } from '../hooks/useTheme';
import type { PhotoDenial } from '../types/Photo';
import { PhotoBox } from './PhotoBox';
import { Card } from './primitives/Card';
import { ErrorText } from './primitives/ErrorText';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

interface PhotoFieldProps {
  uri?: string;
  denial?: PhotoDenial;
  error?: string;
  /** Zet de foto vast tijdens het posten, zodat de geposte foto gelijk is aan het voorbeeld (Story_003 AC2, review B1). */
  disabled?: boolean;
  /** Laat dit weg waar geen camera is, zoals op web (Story_004, AC5). */
  onTakePhoto?: () => void;
  onPickPhoto: () => void;
  onRemove: () => void;
  onPreviewError: () => void;
  onOpenSettings: () => void;
  /** Staat tussen het voorbeeld en "Verwijder foto", en alleen als er een foto is (Story_005, het locatieblok). */
  children?: React.ReactNode;
  testID: string;
}

/**
 * Het optionele fotoblok op Toevoegen: knoppen, voorbeeld en meldingen (Story_003 en Story_004, design hoofdstuk 3).
 * Toont alleen wat het krijgt. Het scherm bewaart de foto en roept de service op.
 */
export function PhotoField({
  uri,
  denial,
  error,
  disabled = false,
  onTakePhoto,
  onPickPhoto,
  onRemove,
  onPreviewError,
  onOpenSettings,
  children,
  testID,
}: PhotoFieldProps) {
  const { t } = useLanguage();
  const colors = useColors();

  return (
    <Stack gap="md">
      <Text size="lg" weight="medium" color={colors.textSecondary}>{t('photo.title')}</Text>

      {uri !== undefined && (
        <>
          <PhotoBox
            uri={uri}
            aspectRatio={4 / 3}
            accessibilityLabel={t('photo.preview')}
            onError={onPreviewError}
            testID={`${testID}-preview`}
          />
          {children}
          <StyledButton
            label={t('photo.remove')}
            variant="secondary"
            onPress={onRemove}
            disabled={disabled}
            testID={`${testID}-remove`}
          />
          <Text size="sm" color={colors.textSecondary}>{t('photo.replaces')}</Text>
        </>
      )}

      {onTakePhoto !== undefined && (
        <StyledButton
          label={t('photo.take')}
          variant="secondary"
          onPress={onTakePhoto}
          disabled={disabled}
          testID={`${testID}-camera`}
        />
      )}
      <StyledButton
        label={t('photo.pick')}
        variant="secondary"
        onPress={onPickPhoto}
        disabled={disabled}
        testID={`${testID}-gallery`}
      />

      {denial !== undefined && (
        <Card testID={`${testID}-denied`}>
          <Stack padding="md" gap="md">
            <Text announce>{t('photo.cameraDenied')}</Text>
            {!denial.canAskAgain && (
              <StyledButton label={t('photo.openSettings')} variant="secondary" onPress={onOpenSettings} testID={`${testID}-settings`} />
            )}
          </Stack>
        </Card>
      )}
      {error !== undefined && <ErrorText testID={`${testID}-error`}>{error}</ErrorText>}
    </Stack>
  );
}

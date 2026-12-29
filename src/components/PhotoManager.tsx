import { useLanguage } from '../hooks/useLanguage';
import type { PhotoManagerState } from '../hooks/usePhotoManager';
import { useColors } from '../hooks/useTheme';
import { Card } from './primitives/Card';
import { ErrorText } from './primitives/ErrorText';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

interface PhotoManagerProps {
  /** Wat `usePhotoManager` teruggeeft. */
  photo: PhotoManagerState;
  /** Of er een foto bewaard is, ook als ze niet laadt (design, K18). */
  hasPhoto: boolean;
  /** Zet dit uit waar geen camera is, zoals op web (BR-60). */
  canTakePhoto: boolean;
  addLabel: string;
  changeLabel: string;
  removeLabel: string;
  title: string;
  /** Zegt wie de foto ziet en dat ze meteen bewaard wordt. */
  hint: string;
  testID: string;
}

/**
 * De knop en de kaart om één bewaarde foto te beheren: de profielfoto (Story_016) of de banner van een groep (Story_017).
 * Dicht is het één knop. Open is het een kaart met alle keuzes, onder elkaar. Toont alleen wat het krijgt.
 * Er is geen voorbeeld en geen bevestiging: een gekozen foto wordt meteen bewaard (design hoofdstuk 8).
 */
export function PhotoManager({
  photo,
  hasPhoto,
  canTakePhoto,
  addLabel,
  changeLabel,
  removeLabel,
  title,
  hint,
  testID,
}: PhotoManagerProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const isBusy = photo.busy !== undefined;

  if (!photo.isOpen) {
    return <StyledButton label={hasPhoto ? changeLabel : addLabel} variant="secondary" onPress={photo.open} testID={`${testID}-edit`} />;
  }

  return (
    <Card highlighted>
      <Stack gap="md" padding="lg">
        <Text size="lg" weight="bold" font="display" accessibilityRole="header" focusOnMount>{title}</Text>
        <Text size="sm" color={colors.textSecondary}>{hint}</Text>
        {canTakePhoto && (
          <StyledButton
            label={t('photo.take')}
            variant="secondary"
            onPress={photo.takePhoto}
            disabled={isBusy}
            isLoading={photo.busy === 'camera'}
            testID={`${testID}-camera`}
          />
        )}
        <StyledButton
          label={t('photo.pick')}
          variant="secondary"
          onPress={photo.pickPhoto}
          disabled={isBusy}
          isLoading={photo.busy === 'gallery'}
          testID={`${testID}-gallery`}
        />
        {hasPhoto && (
          <StyledButton
            label={removeLabel}
            variant="secondary"
            onPress={photo.removePhoto}
            disabled={isBusy}
            isLoading={photo.busy === 'remove'}
            testID={`${testID}-remove`}
          />
        )}
        {isBusy && (
          <Text announce testID={`${testID}-busy`}>{photo.busy === 'remove' ? t('photo.removing') : t('photo.saving')}</Text>
        )}
        {photo.denial !== undefined && (
          <Card testID={`${testID}-denied`}>
            <Stack padding="md" gap="md">
              <Text announce>{t('photo.cameraDeniedShort')}</Text>
              {!photo.denial.canAskAgain && (
                <StyledButton label={t('photo.openSettings')} variant="secondary" onPress={photo.openSettings} testID={`${testID}-settings`} />
              )}
            </Stack>
          </Card>
        )}
        {photo.error !== undefined && <ErrorText testID={`${testID}-error`}>{t(photo.error)}</ErrorText>}
        <StyledButton label={t('common.cancel')} variant="secondary" onPress={photo.close} disabled={isBusy} testID={`${testID}-cancel`} />
      </Stack>
    </Card>
  );
}

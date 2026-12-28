import { useLanguage } from '../hooks/useLanguage';
import type { TranslationKey } from '../i18n';
import { useColors } from '../hooks/useTheme';
import type { LocationStatus } from '../types/Location';
import { Card } from './primitives/Card';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Spinner } from './primitives/Spinner';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

interface LocationFieldProps {
  status: LocationStatus;
  /** Zet de locatie vast tijdens het posten, net als de foto (review B1). */
  disabled?: boolean;
  onAdd: () => void;
  onRemove: () => void;
  testID: string;
}

/** De uitleg bij elke toestand (Story_005, tabel in design hoofdstuk 3). */
const DESCRIPTIONS: Record<LocationStatus['kind'], TranslationKey> = {
  ask: 'location.askText',
  loading: 'location.loading',
  found: 'location.addedText',
  removed: 'location.removed',
  denied: 'location.denied',
  unavailable: 'location.unavailable',
};

/**
 * Het locatieblok onder de foto op Toevoegen: altijd de huidige toestand, met hoogstens één knop (Story_005, AC1 tot AC5).
 * Toont alleen wat het krijgt. Het scherm bewaart de toestand en roept de service op.
 */
export function LocationField({ status, disabled = false, onAdd, onRemove, testID }: LocationFieldProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const foundTitle = status.kind === 'found' ? (status.location.label ?? t('location.added')) : undefined;
  const title = status.kind === 'ask' ? t('location.askTitle') : foundTitle;

  return (
    <Card testID={`${testID}-status`}>
      <Stack padding="md" gap="md">
        <Row gap="md" align="flex-start">
          {status.kind === 'loading' ? (
            <Spinner color={colors.accent} />
          ) : (
            <Icon name="location-outline" color={colors.accent} />
          )}
          <Stack flex={1}>
            {title !== undefined && <Text weight="bold" announce>{title}</Text>}
            <Text announce>{t(DESCRIPTIONS[status.kind])}</Text>
          </Stack>
        </Row>
        {status.kind === 'ask' && (
          <StyledButton label={t('location.add')} variant="secondary" onPress={onAdd} disabled={disabled} testID={`${testID}-add`} />
        )}
        {status.kind === 'found' && (
          <StyledButton label={t('location.remove')} variant="secondary" onPress={onRemove} disabled={disabled} testID={`${testID}-remove`} />
        )}
      </Stack>
    </Card>
  );
}

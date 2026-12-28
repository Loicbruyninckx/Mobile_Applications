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

/** Kiest de titel en de uitleg bij een toestand (Story_005, tabel in design hoofdstuk 3). */
function getTexts(status: LocationStatus): { title?: string; description: string } {
  switch (status.kind) {
    case 'ask':
      return {
        title: 'Je groep ziet waar je bent.',
        description: 'Je groep kan de exacte plek op een kaart openen. Wil je dat niet? Post dan gewoon verder.',
      };
    case 'loading':
      return { description: 'Locatie ophalen…' };
    case 'found':
      return {
        title: status.location.label ?? 'Locatie toegevoegd',
        description: 'Je groep ziet waar je bent. Na het posten kan je de locatie niet meer verwijderen.',
      };
    case 'removed':
      return { description: 'Geen locatie bij deze foto.' };
    case 'denied':
      return {
        description:
          'Geen toegang tot je locatie. Je kan gewoon posten zonder locatie. Toch delen? Sta locatie toe in je instellingen.',
      };
    case 'unavailable':
      return { description: 'We vinden je locatie niet. Je kan gewoon posten zonder locatie.' };
  }
}

/**
 * Het locatieblok onder de foto op Toevoegen: altijd de huidige toestand, met hoogstens één knop (Story_005, AC1 tot AC5).
 * Toont alleen wat het krijgt. Het scherm bewaart de toestand en roept de service op.
 */
export function LocationField({ status, disabled = false, onAdd, onRemove, testID }: LocationFieldProps) {
  const colors = useColors();
  const { title, description } = getTexts(status);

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
            <Text announce>{description}</Text>
          </Stack>
        </Row>
        {status.kind === 'ask' && (
          <StyledButton label="Locatie toevoegen" variant="secondary" onPress={onAdd} disabled={disabled} testID={`${testID}-add`} />
        )}
        {status.kind === 'found' && (
          <StyledButton label="Verwijder locatie" variant="secondary" onPress={onRemove} disabled={disabled} testID={`${testID}-remove`} />
        )}
      </Stack>
    </Card>
  );
}

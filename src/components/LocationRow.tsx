import { useState } from 'react';
import { colors } from '../theme/colors';
import type { RatingLocation } from '../types/Location';
import { Icon } from './primitives/Icon';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { TextLink } from './TextLink';

interface LocationRowProps {
  location: RatingLocation;
  /** Opent de plek op een kaart. Mislukt dat, dan toont de regel de foutmelding. */
  onOpenMap: (location: RatingLocation) => Promise<void>;
  testID?: string;
}

/** De plaatsnaam met "Open in kaart" onder een rating in de feed en in Mijn ratings (Story_005, AC6 en AC7). */
export function LocationRow({ location, onOpenMap, testID }: LocationRowProps) {
  const [error, setError] = useState<string | undefined>();

  const handleOpen = () => {
    setError(undefined);
    onOpenMap(location).catch((e: unknown) => setError(e instanceof Error ? e.message : undefined));
  };

  return (
    <Stack testID={testID}>
      <Row gap="sm">
        <Icon name="location-outline" size={20} color={colors.textSecondary} />
        <Stack flex={1}>
          <Text color={colors.textSecondary} numberOfLines={2}>{location.label ?? 'Locatie'}</Text>
        </Stack>
        <TextLink label="Open in kaart" onPress={handleOpen} testID={testID !== undefined ? `${testID}-open` : undefined} />
      </Row>
      {error !== undefined && <Text color={colors.error} announce>{error}</Text>}
    </Stack>
  );
}

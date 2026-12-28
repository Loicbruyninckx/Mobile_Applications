import { useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import type { Message } from '../i18n';
import { toMessage } from '../i18n/AppError';
import { useColors, useIsLargeText } from '../hooks/useTheme';
import type { RatingLocation } from '../types/Location';
import { ErrorText } from './primitives/ErrorText';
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
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  const [error, setError] = useState<Message | undefined>();

  const handleOpen = () => {
    setError(undefined);
    onOpenMap(location).catch((e: unknown) => setError(toMessage(e, 'errors.mapOpen')));
  };

  const link = (
    <TextLink label={t('location.openMap')} onPress={handleOpen} testID={testID !== undefined ? `${testID}-open` : undefined} />
  );

  return (
    <Stack testID={testID}>
      <Row gap="sm">
        <Icon name="location-outline" size={20} color={colors.textSecondary} />
        <Stack flex={1}>
          <Text color={colors.textSecondary}>{location.label ?? t('location.place')}</Text>
        </Stack>
        {!isLargeText && link}
      </Row>
      {isLargeText && link}
      {error !== undefined && <ErrorText>{t(error)}</ErrorText>}
    </Stack>
  );
}

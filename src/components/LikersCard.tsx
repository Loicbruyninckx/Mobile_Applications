import { useLanguage } from '../hooks/useLanguage';
import { useLikers } from '../hooks/useLikers';
import { useColors } from '../hooks/useTheme';
import type { Liker } from '../types/Like';
import { Avatar } from './primitives/Avatar';
import { Card } from './primitives/Card';
import { ErrorText } from './primitives/ErrorText';
import { Row } from './primitives/Row';
import { Spinner } from './primitives/Spinner';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

interface LikersCardProps {
  ratingId: string;
  testID?: string;
}

/** Wie een rating leuk vindt, met jezelf bovenaan (Story_025, AC4). Iemand buiten je groepen heet "Onbekend" (BR-86). */
export function LikersCard({ ratingId, testID }: LikersCardProps) {
  const { t } = useLanguage();
  const colors = useColors();
  const { me, others, error, retry } = useLikers(ratingId);

  const renderLiker = ({ userId, name, avatarUri }: Liker, label: string) => (
    <Row key={userId} gap="md">
      <Avatar name={name} uri={avatarUri} size="md" />
      <Stack flex={1}>
        <Text weight="bold" testID={`liker-${userId}`}>{label}</Text>
      </Stack>
    </Row>
  );

  const renderLikers = () => {
    if (others !== undefined) {
      return (
        <>
          {me !== undefined && renderLiker(me, t('common.you'))}
          {others.map((liker) => renderLiker(liker, liker.name ?? t('common.unknown')))}
        </>
      );
    }
    if (error === undefined) return <Spinner color={colors.accent} />;
    return (
      <>
        <ErrorText testID="likers-error">{t(error)}</ErrorText>
        <StyledButton label={t('common.retry')} variant="secondary" onPress={retry} testID="likers-retry" />
      </>
    );
  };

  return (
    <Card testID={testID}>
      <Stack padding="md" gap="md">
        <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('likes.title')}</Text>
        {renderLikers()}
      </Stack>
    </Card>
  );
}

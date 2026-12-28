import { useColors } from '../hooks/useTheme';
import { Avatar } from './primitives/Avatar';
import { FocusPressable } from './primitives/FocusPressable';
import { Row } from './primitives/Row';
import { Stack } from './primitives/Stack';
import { Text } from './primitives/Text';

interface HomeHeaderProps {
  dayPart: string;
  username?: string;
  avatarUri?: string;
  onAvatarPress: () => void;
}

export function HomeHeader({ dayPart, username, avatarUri, onAvatarPress }: HomeHeaderProps) {
  const colors = useColors();

  return (
    <Row justify="space-between" gap="md">
      <Stack flex={1}>
        <Text color={colors.textSecondary}>{dayPart}</Text>
        <Text size="xl" weight="bold" testID="home-greeting">
          Hey {username ?? 'daar'}
        </Text>
      </Stack>
      <FocusPressable
        onPress={onAvatarPress}
        ringRadius={28}
        accessibilityRole="link"
        accessibilityLabel="Naar je profiel"
        testID="home-avatar"
      >
        <Avatar name={username} uri={avatarUri} size="lg" ring />
      </FocusPressable>
    </Row>
  );
}

import { useLanguage } from '../hooks/useLanguage';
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
  const { t } = useLanguage();
  const colors = useColors();

  return (
    <Row justify="space-between" gap="md">
      <Stack flex={1}>
        <Text color={colors.textSecondary}>{dayPart}</Text>
        <Text size="xl" weight="bold" accessibilityRole="header" testID="home-greeting">
          {t('home.greeting', { name: username ?? t('home.greetingFallback') })}
        </Text>
      </Stack>
      <FocusPressable
        onPress={onAvatarPress}
        ringRadius={28}
        accessibilityRole="link"
        accessibilityLabel={t('home.toProfile')}
        testID="home-avatar"
      >
        <Avatar name={username} uri={avatarUri} size="lg" ring />
      </FocusPressable>
    </Row>
  );
}

import { useState } from 'react';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Avatar } from '../../src/components/primitives/Avatar';
import { Card } from '../../src/components/primitives/Card';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { MenuRow } from '../../src/components/MenuRow';
import { colors } from '../../src/theme/colors';

export default function ProfielScreen() {
  const { user, logout, isLoading } = useAuthStore();
  const [logoutError, setLogoutError] = useState<string | undefined>();

  /** Logt uit en toont een melding als dat mislukt, bijvoorbeeld zonder internet (Story_001, AC4, review N2). */
  const handleLogout = async () => {
    setLogoutError(undefined);
    try {
      await logout();
    } catch (e) {
      setLogoutError(e instanceof Error ? e.message : 'Uitloggen is mislukt. Probeer opnieuw.');
    }
  };

  return (
    <Screen padding="lg" testID="profile-screen">
      <Stack gap="lg">
        {user !== undefined && (
          <Stack gap="md" align="center">
            <Avatar name={user.username} size="xl" ring />
            <Stack align="center">
              <Text size="xl" weight="bold" align="center">{user.username}</Text>
              <Text size="lg" color={colors.textSecondary} align="center">{user.email}</Text>
            </Stack>
          </Stack>
        )}
        <Stack gap="sm">
          <Card>
            <MenuRow label="Uitloggen" onPress={handleLogout} isLoading={isLoading} danger testID="logout-button" />
          </Card>
          {logoutError !== undefined && (
            <Text color={colors.error} testID="logout-error">{logoutError}</Text>
          )}
        </Stack>
      </Stack>
    </Screen>
  );
}

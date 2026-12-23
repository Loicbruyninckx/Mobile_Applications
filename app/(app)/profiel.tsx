import { useEffect, useState } from 'react';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Avatar } from '../../src/components/primitives/Avatar';
import { Card } from '../../src/components/primitives/Card';
import { InputField } from '../../src/components/primitives/InputField';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { Toast } from '../../src/components/primitives/Toast';
import { MenuRow } from '../../src/components/MenuRow';
import { StyledButton } from '../../src/components/StyledButton';
import { colors } from '../../src/theme/colors';

/** Toont de eigen gegevens, met de naam wijzigen (Story_008) en uitloggen. */
export default function ProfielScreen() {
  const { user, logout, updateUsername, isLoading } = useAuthStore();
  const [logoutError, setLogoutError] = useState<string | undefined>();

  /** De naam in het veld. `undefined` betekent dat het veld dicht is. */
  const [newUsername, setNewUsername] = useState<string | undefined>();
  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<string | undefined>();

  useEffect(() => {
    if (toast === undefined) return;
    const timer = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  /** Sluit het veld zonder iets te bewaren (Story_008, AC5). */
  const closeUsernameForm = () => {
    setNewUsername(undefined);
    setUsernameError(undefined);
  };

  /** Bewaart de nieuwe naam. Bij een fout blijft het veld open met wat de gebruiker typte (Story_008, AC1, AC3 en AC4). */
  const handleSaveUsername = async () => {
    if (newUsername === undefined) return;
    setUsernameError(undefined);
    setIsSaving(true);
    try {
      await updateUsername(newUsername);
      closeUsernameForm();
      setToast('Je gebruikersnaam is aangepast.');
    } catch (e) {
      setUsernameError(e instanceof Error ? e.message : 'Opslaan mislukt. Probeer opnieuw.');
    } finally {
      setIsSaving(false);
    }
  };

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
    <Stack flex={1}>
      <Screen padding="lg" testID="profile-screen">
        <Stack gap="lg">
          {user !== undefined && (
            <Stack gap="md">
              <Stack gap="md" align="center">
                <Avatar name={user.username} size="xl" ring />
                <Stack align="center">
                  <Text size="xl" weight="bold" align="center" testID="profile-username">{user.username}</Text>
                  <Text size="lg" color={colors.textSecondary} align="center">{user.email}</Text>
                </Stack>
                {newUsername === undefined && (
                  <StyledButton
                    label="Wijzig"
                    accessibilityLabel="Wijzig gebruikersnaam"
                    variant="secondary"
                    onPress={() => setNewUsername(user.username)}
                    testID="username-edit"
                  />
                )}
              </Stack>
              {newUsername !== undefined && (
                <Card highlighted>
                  <Stack gap="md" padding="lg">
                    <Text size="lg" weight="bold" font="display">Gebruikersnaam wijzigen</Text>
                    {/* Geen maxLength: anders wordt een te lange naam stil afgeknipt (design.md, Story_008). */}
                    <InputField
                      label="Gebruikersnaam"
                      value={newUsername}
                      onChangeText={setNewUsername}
                      error={usernameError}
                      testID="profile-username-input"
                    />
                    <Text size="sm" color={colors.textSecondary}>3 tot 30 tekens. Je vrienden zien deze naam.</Text>
                    <StyledButton label="Opslaan" onPress={handleSaveUsername} isLoading={isSaving} testID="username-save" />
                    <StyledButton
                      label="Annuleren"
                      variant="secondary"
                      onPress={closeUsernameForm}
                      disabled={isSaving}
                      testID="username-cancel"
                    />
                  </Stack>
                </Card>
              )}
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

      <Toast visible={toast !== undefined} message={toast ?? ''} variant="success" testID="profile-toast" />
    </Stack>
  );
}

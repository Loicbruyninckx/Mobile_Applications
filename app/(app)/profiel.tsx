import { useCallback, useEffect, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { Message } from '../../src/i18n';
import { toMessage } from '../../src/i18n/AppError';
import { useLanguage } from '../../src/hooks/useLanguage';
import { useLoadOnFocus } from '../../src/hooks/useLoadOnFocus';
import { usePhotoManager } from '../../src/hooks/usePhotoManager';
import { canTakePhoto, deleteAccount } from '../../src/services';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useProfileCardStore } from '../../src/state/useProfileCardStore';
import { Avatar } from '../../src/components/primitives/Avatar';
import { Card } from '../../src/components/primitives/Card';
import { Divider } from '../../src/components/primitives/Divider';
import { ErrorText } from '../../src/components/primitives/ErrorText';
import { InputField } from '../../src/components/primitives/InputField';
import { Row } from '../../src/components/primitives/Row';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Text } from '../../src/components/primitives/Text';
import { Toast } from '../../src/components/primitives/Toast';
import { BackButton } from '../../src/components/BackButton';
import { DeleteAccountConfirm } from '../../src/components/DeleteAccountConfirm';
import { MenuRow } from '../../src/components/MenuRow';
import { PhotoManager } from '../../src/components/PhotoManager';
import { StyledButton } from '../../src/components/StyledButton';
import { useColors } from '../../src/hooks/useTheme';

/** Toont de eigen gegevens, met de profielfoto (Story_016), de naam wijzigen (Story_008), de instellingen (Story_014), de privacyverklaring (Story_010), uitloggen en het account verwijderen (Story_009). */
export default function ProfielScreen() {
  const { t } = useLanguage();
  const colors = useColors();
  const { user, logout, updateUsername, clearUser, isLoading, loadAvatar, saveAvatar, removeAvatar } = useAuthStore();
  const takeRequestedCard = useProfileCardStore((state) => state.take);
  const [logoutError, setLogoutError] = useState<Message | undefined>();

  /** De naam in het veld. `undefined` betekent dat het veld dicht is. */
  const [newUsername, setNewUsername] = useState<string | undefined>();
  const [usernameError, setUsernameError] = useState<Message | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<Message | undefined>();

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<Message | undefined>();
  const [isDeleting, setIsDeleting] = useState(false);
  /** Hetzelfde als `isDeleting`, maar ook te lezen op het moment dat de gebruiker van tab wisselt. */
  const isDeletingRef = useRef(false);

  useLoadOnFocus(loadAvatar);

  const profilePhoto = usePhotoManager({
    onSave: async (uri) => {
      await saveAvatar(uri);
      setToast({ key: 'profile.photoSaved' });
    },
    onRemove: async () => {
      await removeAvatar();
      setToast({ key: 'profile.photoRemoved' });
    },
    saveError: 'errors.profilePhotoSave',
    removeError: 'errors.profilePhotoRemove',
  });
  /** Tijdens het bewaren van een foto kan je niet uitloggen of je account verwijderen, anders kan ze achterblijven (design, K17). */
  const isPhotoBusy = profilePhoto.busy !== undefined;

  /** Sluit de bevestiging zonder iets te verwijderen (Story_009, AC2). */
  const closeDelete = useCallback(() => {
    setIsConfirmingDelete(false);
    setDeleteError(undefined);
  }, []);

  // Een andere tab openen annuleert ook. Tijdens het verwijderen niet, anders ziet de gebruiker een fout nooit.
  useFocusEffect(
    useCallback(
      () => () => {
        if (!isDeletingRef.current) closeDelete();
      },
      [closeDelete],
    ),
  );

  /** Opent de kaart die Instellingen vroeg. Wordt er nog iets bewaard, dan blijft die kaart staan (Story_027, AC4). */
  const openRequestedCard = useRef(() => {});
  openRequestedCard.current = () => {
    const card = takeRequestedCard();
    if (card === undefined || user === undefined || isPhotoBusy || isSaving) return;
    if (card === 'photo') {
      closeUsernameForm();
      if (!profilePhoto.isOpen) profilePhoto.open();
    } else {
      if (profilePhoto.isOpen) profilePhoto.close();
      if (newUsername === undefined) setNewUsername(user.username);
    }
  };
  useFocusEffect(useCallback(() => openRequestedCard.current(), []));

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
      setToast({ key: 'profile.usernameSaved' });
    } catch (e) {
      setUsernameError(toMessage(e, 'errors.saveFailed'));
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
      setLogoutError(toMessage(e, 'errors.logoutFailed'));
    }
  };

  /** Verwijdert het account. Lukt het, dan volgt het loginscherm. Bij een fout blijft de bevestiging open (Story_009, AC3, AC7 en AC8). */
  const handleDelete = async () => {
    if (isDeletingRef.current) return;
    isDeletingRef.current = true;
    setIsDeleting(true);
    setDeleteError(undefined);
    try {
      await deleteAccount();
      clearUser();
    } catch (e) {
      setDeleteError(toMessage(e, 'errors.deleteFailed'));
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
    }
  };

  if (isConfirmingDelete) {
    return (
      <DeleteAccountConfirm onConfirm={handleDelete} onCancel={closeDelete} isDeleting={isDeleting} error={deleteError && t(deleteError)} />
    );
  }

  const photoManager = user !== undefined && (!profilePhoto.isOpen ? (
    <StyledButton
      label={t(user.avatar.path !== undefined ? 'profile.photoChange' : 'profile.photoAdd')}
      variant="secondary"
      onPress={profilePhoto.open}
      testID="profile-photo-edit"
    />
  ) : (
    <PhotoManager
      photo={profilePhoto}
      hasPhoto={user.avatar.path !== undefined}
      canTakePhoto={canTakePhoto}
      removeLabel={t('photo.remove')}
      title={t('profile.photoTitle')}
      hint={t('profile.photoHint')}
      testID="profile-photo"
    />
  ));
  /** Er is hoogstens één kaart open. Dan zijn de knoppen "Foto wijzigen" en "Wijzig" weg (design, K16). */
  const isCardOpen = newUsername !== undefined || profilePhoto.isOpen;

  return (
    <Stack flex={1}>
      <Screen padding="lg" testID="profile-screen">
        <Stack gap="lg">
          {user !== undefined && (
            <Stack gap="md">
              <Row justify="flex-end">
                <BackButton
                  icon="settings-outline"
                  label={t('profile.settings')}
                  onPress={() => router.navigate('/instellingen')}
                  testID="settings-button"
                />
              </Row>
              <Stack gap="md" align="center">
                <Avatar
                  name={user.username}
                  uri={user.avatar.uri}
                  size="xl"
                  ring
                  accessibilityLabel={user.avatar.path !== undefined ? t('profile.photoLabel') : t('profile.photoNone')}
                  testID="profile-photo"
                />
                {!isCardOpen && photoManager}
                <Stack align="center">
                  <Text size="xl" weight="bold" align="center" testID="profile-username" accessibilityRole="header">{user.username}</Text>
                  <Text size="lg" color={colors.textSecondary} align="center">{user.email}</Text>
                </Stack>
                {!isCardOpen && (
                  <StyledButton
                    label={t('common.change')}
                    accessibilityLabel={t('profile.changeUsername')}
                    variant="secondary"
                    onPress={() => setNewUsername(user.username)}
                    testID="username-edit"
                  />
                )}
              </Stack>
              {profilePhoto.isOpen && photoManager}
              {newUsername !== undefined && (
                <Card highlighted>
                  <Stack gap="md" padding="lg">
                    <Text size="lg" weight="bold" font="display" accessibilityRole="header" focusOnMount>{t('profile.usernameTitle')}</Text>
                    {/* Geen maxLength: anders wordt een te lange naam stil afgeknipt (design.md, Story_008). */}
                    <InputField
                      label={t('login.username')}
                      value={newUsername}
                      onChangeText={setNewUsername}
                      error={usernameError && t(usernameError)}
                      testID="profile-username-input"
                    />
                    <Text size="sm" color={colors.textSecondary}>{t('profile.usernameHint')}</Text>
                    <StyledButton label={t('profile.save')} onPress={handleSaveUsername} isLoading={isSaving} testID="username-save" />
                    <StyledButton
                      label={t('common.cancel')}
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
              <MenuRow label={t('profile.privacy')} onPress={() => router.push('/privacy')} testID="privacy-row" />
              <Divider />
              <MenuRow label={t('profile.logout')} onPress={handleLogout} isLoading={isLoading} disabled={isPhotoBusy} danger testID="logout-button" />
            </Card>
            {logoutError !== undefined && (
              <ErrorText testID="logout-error">{t(logoutError)}</ErrorText>
            )}
          </Stack>
          <Card>
            <MenuRow
              label={t('profile.deleteAccount')}
              onPress={() => {
                profilePhoto.close();
                setIsConfirmingDelete(true);
              }}
              disabled={isPhotoBusy}
              danger
              testID="delete-account-button"
            />
          </Card>
        </Stack>
      </Screen>

      <Toast visible={toast !== undefined} message={toast !== undefined ? t(toast) : ''} variant="success" testID="profile-toast" />
    </Stack>
  );
}

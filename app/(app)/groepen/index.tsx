import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import type { Message } from '../../../src/i18n';
import { toMessage } from '../../../src/i18n/AppError';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { canScanQrCode } from '../../../src/services/cameraService';
import {
  createGroup,
  getMyGroupList,
  GROUP_NAME_MAX,
  INVITE_CODE_LENGTH,
  joinGroupByCode,
  normalizeInviteCode,
} from '../../../src/services/groupService';
import { Screen } from '../../../src/components/primitives/Screen';
import { Stack } from '../../../src/components/primitives/Stack';
import { Row } from '../../../src/components/primitives/Row';
import { Text } from '../../../src/components/primitives/Text';
import { Card } from '../../../src/components/primitives/Card';
import { InputField } from '../../../src/components/primitives/InputField';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { ErrorText } from '../../../src/components/primitives/ErrorText';
import { Toast } from '../../../src/components/primitives/Toast';
import { StyledButton } from '../../../src/components/StyledButton';
import { GroupCard } from '../../../src/components/GroupCard';
import { CardSkeleton } from '../../../src/components/CardSkeleton';
import { useJoinResult } from '../../../src/hooks/useJoinResult';
import { useLoadOnFocus } from '../../../src/hooks/useLoadOnFocus';
import { useColors, useIsLargeText } from '../../../src/hooks/useTheme';
import type { GroupListItem, JoinGroupResult } from '../../../src/types/Group';

interface ToastState {
  message: Message;
  emoji?: string;
  variant: 'default' | 'success';
}

/** De melding na het joinen, gelijk voor een getypte en een gescande code (Story_006, AC3). */
function toJoinToast({ groupName, alreadyMember }: JoinGroupResult): ToastState {
  return alreadyMember
    ? { message: { key: 'groups.alreadyMember', values: { group: groupName } }, variant: 'default' }
    : { message: { key: 'groups.joined', values: { group: groupName } }, emoji: '🍻', variant: 'success' };
}

function openGroup(id: string) {
  router.push({ pathname: '/groepen/[id]', params: { id } });
}

export default function GroepenScreen() {
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  const { joinResult, setJoinResult } = useJoinResult();
  const [groups, setGroups] = useState<GroupListItem[] | undefined>();
  const [loadError, setLoadError] = useState<Message | undefined>();

  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<Message | undefined>();
  const [toast, setToast] = useState<ToastState | undefined>();

  const [newGroupName, setNewGroupName] = useState<string | undefined>();
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<Message | undefined>();

  const requestId = useRef(0);

  /** Laadt de groepen met hun banner. Alleen het antwoord op de laatste aanvraag telt, anders kan een oude banner terugkomen (Story_017, AC1). */
  const load = useCallback(() => {
    const request = ++requestId.current;
    setLoadError(undefined);
    getMyGroupList()
      .then((loaded) => {
        if (request === requestId.current) setGroups(loaded);
      })
      .catch((e: unknown) => {
        if (request === requestId.current) setLoadError(toMessage(e, 'errors.loadFailed'));
      });
  }, []);

  useLoadOnFocus(load);

  // Het resultaat komt van het scanscherm. Wis het, zodat de melding maar één keer komt (Story_006, AC3).
  useEffect(() => {
    if (joinResult === undefined) return;
    setToast(toJoinToast(joinResult));
    setJoinResult(undefined);
  }, [joinResult, setJoinResult]);

  useEffect(() => {
    if (toast === undefined) return;
    const timer = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleJoin = async () => {
    setJoinError(undefined);
    setIsJoining(true);
    try {
      const result = await joinGroupByCode(joinCode);
      setJoinCode('');
      setToast(toJoinToast(result));
      load();
    } catch (e) {
      setJoinError(toMessage(e, 'errors.joinFailed'));
    } finally {
      setIsJoining(false);
    }
  };

  const handleCreate = async () => {
    if (newGroupName === undefined) return;
    setCreateError(undefined);
    setIsCreating(true);
    try {
      const group = await createGroup(newGroupName);
      setNewGroupName(undefined);
      openGroup(group.id);
    } catch (e) {
      setCreateError(toMessage(e, 'errors.createFailed'));
    } finally {
      setIsCreating(false);
    }
  };

  const renderGroups = () => {
    if (loadError !== undefined && groups === undefined) {
      return (
        <EmptyState
          title={t('common.somethingWrong')}
          description={t(loadError)}
          action={<StyledButton label={t('common.retry')} onPress={load} testID="groups-retry" />}
        />
      );
    }
    if (groups === undefined) {
      return (
        <Stack gap="md">
          <CardSkeleton />
          <CardSkeleton />
        </Stack>
      );
    }
    if (groups.length === 0) {
      return (
        <Stack testID="group-list">
          <EmptyState
            title={t('groups.noneTitle')}
            description={t('groups.noneText')}
          />
        </Stack>
      );
    }
    return (
      <Stack gap="md" testID="group-list">
        {groups.map((group) => (
          <GroupCard
            key={group.id}
            name={group.name}
            memberCount={group.memberCount}
            bannerUri={group.bannerUri}
            bannerTestID={`group-banner-thumb-${group.id}`}
            onPress={() => openGroup(group.id)}
            testID={`group-card-${group.id}`}
          />
        ))}
      </Stack>
    );
  };

  const codeField = (
    <InputField
      label={t('groups.codeLabel')}
      showLabel={false}
      variant="code"
      value={joinCode}
      onChangeText={(text) => setJoinCode(normalizeInviteCode(text))}
      placeholder="K7P2QX"
      autoCapitalize="characters"
      maxLength={INVITE_CODE_LENGTH}
      testID="join-code-input"
    />
  );
  const joinButton = (
    <StyledButton label={t('groups.join')} variant="dark" onPress={handleJoin} isLoading={isJoining} testID="join-button" />
  );

  return (
    <Stack flex={1}>
      <Screen padding="lg">
        <Stack gap="lg">
          <Row justify="space-between" gap="md" wrap>
            <Text size="xl" weight="bold" accessibilityRole="header">{t('groups.title')}</Text>
            {newGroupName === undefined && (
              <StyledButton
                label={t('groups.new')}
                variant="secondary"
                onPress={() => setNewGroupName('')}
                testID="new-group-button"
              />
            )}
          </Row>

          <Card variant="accent">
            <Stack gap="md" padding="lg">
              <Stack>
                <Text size="xl" weight="bold" color={colors.onAccent} accessibilityRole="header">{t('groups.gotCode')}</Text>
                <Text color={colors.onAccent}>
                  {canScanQrCode ? t('groups.typeOrScan') : t('groups.typeOnly')}
                </Text>
              </Stack>
              {isLargeText ? (
                <Stack gap="sm">
                  {codeField}
                  {joinButton}
                </Stack>
              ) : (
                <Row gap="sm" align="flex-end">
                  <Stack flex={1}>{codeField}</Stack>
                  {joinButton}
                </Row>
              )}
              {joinError !== undefined && (
                <ErrorText weight="bold" variant="onAccent" testID="join-error">{t(joinError)}</ErrorText>
              )}
              {canScanQrCode && (
                <StyledButton
                  label={t('groups.scan')}
                  variant="dark"
                  onPress={() => router.push('/groepen/scan')}
                  testID="scan-qr-button"
                />
              )}
            </Stack>
          </Card>

          {newGroupName !== undefined && (
            <Card highlighted>
              <Stack gap="md" padding="lg">
                <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('groups.newTitle')}</Text>
                <InputField
                  label={t('groups.nameLabel')}
                  value={newGroupName}
                  onChangeText={setNewGroupName}
                  placeholder={t('groups.nameExample')}
                  autoCapitalize="words"
                  maxLength={GROUP_NAME_MAX}
                  testID="new-group-name"
                />
                <Text size="sm" color={colors.textSecondary}>
                  {t('groups.codeInfo')}
                </Text>
                {createError !== undefined && <ErrorText>{t(createError)}</ErrorText>}
                <StyledButton label={t('groups.create')} onPress={handleCreate} isLoading={isCreating} testID="create-group-button" />
                <StyledButton
                  label={t('common.cancel')}
                  variant="secondary"
                  onPress={() => {
                    setNewGroupName(undefined);
                    setCreateError(undefined);
                  }}
                />
              </Stack>
            </Card>
          )}

          <Stack gap="md">
            {renderGroups()}
          </Stack>
        </Stack>
      </Screen>

      <Toast visible={toast !== undefined} message={toast !== undefined ? t(toast.message) : ''} emoji={toast?.emoji} variant={toast?.variant} testID="join-toast" />
    </Stack>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { countKey, type Message } from '../../../src/i18n';
import { toMessage } from '../../../src/i18n/AppError';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { getGroup, getGroupMembers, toGroupQrText } from '../../../src/services/groupService';
import { copyToClipboard } from '../../../src/services/clipboardService';
import { useAuthStore } from '../../../src/state/useAuthStore';
import { Screen } from '../../../src/components/primitives/Screen';
import { Stack } from '../../../src/components/primitives/Stack';
import { Row } from '../../../src/components/primitives/Row';
import { Text } from '../../../src/components/primitives/Text';
import { Card } from '../../../src/components/primitives/Card';
import { Divider } from '../../../src/components/primitives/Divider';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { Skeleton } from '../../../src/components/primitives/Skeleton';
import { Toast } from '../../../src/components/primitives/Toast';
import { StyledButton } from '../../../src/components/StyledButton';
import { BackButton } from '../../../src/components/BackButton';
import { GroupQrCode } from '../../../src/components/GroupQrCode';
import { GroupBanner } from '../../../src/components/GroupBanner';
import { AvatarStack } from '../../../src/components/AvatarStack';
import { MemberRow } from '../../../src/components/MemberRow';
import { CardSkeleton } from '../../../src/components/CardSkeleton';
import { useColors, useIsLargeText } from '../../../src/hooks/useTheme';
import type { Group } from '../../../src/types/Group';
import type { GroupMemberWithProfile } from '../../../src/types/GroupMember';

interface ToastState {
  message: Message;
  variant: 'success' | 'error';
}

/** Gaat altijd naar Groepen, ook als je de groep via de hotspot op Home of via een link opende (Story_002, AC4). */
function goBack() {
  router.dismissTo('/groepen');
}

/** Laat de Android-terugknop hetzelfde doen als de knop op het scherm. Op web doet dit niets (Story_002, AC4). */
function handleAndroidBack() {
  const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
    goBack();
    return true;
  });
  return () => subscription.remove();
}

export default function GroepsdetailScreen() {
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  /** Bij grote letters staat "Kopieer" onder de code, anders past de tekst niet (review N53). */
  const CodeRow = isLargeText ? Stack : Row;
  const { id } = useLocalSearchParams<{ id: string }>();
  const myUserId = useAuthStore((state) => state.user?.id);

  const [group, setGroup] = useState<Group | undefined>();
  const [members, setMembers] = useState<GroupMemberWithProfile[] | undefined>();
  const [error, setError] = useState<Message | undefined>();
  const [toast, setToast] = useState<ToastState | undefined>();

  const load = useCallback(() => {
    setError(undefined);
    Promise.all([getGroup(id), getGroupMembers(id)])
      .then(([loadedGroup, loadedMembers]) => {
        setGroup(loadedGroup);
        setMembers(loadedMembers);
      })
      .catch((e: unknown) => setError(toMessage(e, 'errors.loadFailed')));
  }, [id]);

  useFocusEffect(load);
  useFocusEffect(useCallback(handleAndroidBack, []));

  useEffect(() => {
    if (toast === undefined) return;
    const timer = setTimeout(() => setToast(undefined), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleCopy = async () => {
    if (group === undefined) return;
    const copied = await copyToClipboard(group.inviteCode);
    setToast(
      copied
        ? { message: { key: 'group.copied' }, variant: 'success' }
        : { message: { key: 'group.copyFailed', values: { code: group.inviteCode } }, variant: 'error' },
    );
  };

  if (error !== undefined && group === undefined) {
    return (
      <Screen padding="lg">
        <Stack gap="lg">
          <BackButton onPress={goBack} testID="group-back" />
          <EmptyState
            title={t('group.notFound')}
            description={t(error)}
            action={<StyledButton label={t('common.retry')} onPress={load} />}
          />
        </Stack>
      </Screen>
    );
  }

  const memberCount = members?.length ?? 0;

  return (
    <Stack flex={1}>
      <Screen padding="lg">
        <Stack gap="lg">
          <GroupBanner onBack={goBack} backTestID="group-back" />

          {group === undefined || members === undefined ? (
            <Stack gap="md">
              <Skeleton width="60%" height={32} borderRadius={8} />
              <CardSkeleton />
              <CardSkeleton />
            </Stack>
          ) : (
            <>
              <Row gap="md" justify="space-between">
                <Stack flex={1}>
                  <Text size="xl" weight="bold">{group.name}</Text>
                  <Text color={colors.textSecondary}>{t(countKey('members', memberCount), { number: memberCount })}</Text>
                </Stack>
                <AvatarStack names={members.map((member) => member.username ?? t('common.unknown'))} />
              </Row>

              <Card variant="dashed">
                <Stack gap="md" padding="lg">
                  <CodeRow gap="md">
                    <Stack flex={isLargeText ? undefined : 1}>
                      <Text color={colors.textSecondary}>{t('group.inviteWith')}</Text>
                      <Text size="xl" weight="bold" color={colors.accent}>
                        {group.inviteCode.split('').join(' ')}
                      </Text>
                    </Stack>
                    <StyledButton label={t('group.copy')} onPress={handleCopy} testID="copy-code-button" />
                  </CodeRow>
                  <Row justify="center">
                    <GroupQrCode value={toGroupQrText(group.inviteCode)} groupName={group.name} testID="group-qr" />
                  </Row>
                  <Text size="sm" color={colors.textSecondary}>
                    {t('group.qrInfo')}
                  </Text>
                </Stack>
              </Card>

              <Stack gap="sm">
                <Text size="lg" weight="bold" font="display">{t('group.members')}</Text>
                {members.map((member) => (
                  <Stack key={member.userId}>
                    <MemberRow
                      member={member}
                      isCreator={member.userId === group.createdBy}
                      isMe={member.userId === myUserId}
                      testID={`member-${member.userId}`}
                    />
                    <Divider spacing="md" />
                  </Stack>
                ))}
              </Stack>
            </>
          )}
        </Stack>
      </Screen>

      <Toast visible={toast !== undefined} message={toast !== undefined ? t(toast.message) : ''} variant={toast?.variant} testID="group-toast" />
    </Stack>
  );
}

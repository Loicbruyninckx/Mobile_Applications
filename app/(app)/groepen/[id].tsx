import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { countKey, type Message } from '../../../src/i18n';
import { toMessage } from '../../../src/i18n/AppError';
import { useGoBack } from '../../../src/hooks/useGoBack';
import { useLanguage } from '../../../src/hooks/useLanguage';
import { getGroupDetail, removeGroupBanner, saveGroupBanner, toGroupQrText } from '../../../src/services/groupService';
import { canTakePhoto } from '../../../src/services/photoService';
import { copyToClipboard } from '../../../src/services/clipboardService';
import { openInMap } from '../../../src/services/locationService';
import { FEED_PAGE_SIZE, getGroupFeed } from '../../../src/services/feedService';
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
import { DetailStatus } from '../../../src/components/DetailStatus';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { GroupQrCode } from '../../../src/components/GroupQrCode';
import { GroupBanner } from '../../../src/components/GroupBanner';
import { AvatarStack } from '../../../src/components/AvatarStack';
import { PhotoManager } from '../../../src/components/PhotoManager';
import { HomeSection } from '../../../src/components/HomeSection';
import { RatingFeed } from '../../../src/components/RatingFeed';
import { MemberRow } from '../../../src/components/MemberRow';
import { CardSkeleton } from '../../../src/components/CardSkeleton';
import { useColors, useIsLargeText } from '../../../src/hooks/useTheme';
import { useRatingFeed } from '../../../src/hooks/useRatingFeed';
import { usePhotoManager } from '../../../src/hooks/usePhotoManager';
import type { GroupDetail } from '../../../src/types/Group';
import type { StoredPhoto } from '../../../src/types/Photo';
import { backToGroups } from '../../../src/utils/backNavigation';
import { openRating } from '../../../src/utils/openRating';

interface ToastState {
  message: Message;
  variant: 'success' | 'error';
}

/** Een andere groep begint met een leeg scherm, zodat er nooit iets van de vorige groep staat (Story_022). */
export default function GroepsdetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Groepsdetail key={id} id={id} />;
}

/**
 * Een groep met banner, code, leden en de volledige feed van alleen deze groep (Story_022, AC2).
 * Alleen de maker ziet de knop om de banner te beheren (Story_017, AC2).
 */
function Groepsdetail({ id }: { id: string }) {
  const goBack = useGoBack(backToGroups);
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  /** Bij grote letters staat "Kopieer" altijd onder de code, anders past de tekst niet (review N53). */
  const CodeRow = isLargeText ? Stack : Row;
  const myUserId = useAuthStore((state) => state.user?.id);

  /** De eigen foto komt uit de store, zodat een net gewijzigde foto hier meteen klopt (Story_016, AC1). */
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
  const startAvatarLoad = useAuthStore((state) => state.startAvatarLoad);

  const [detail, setDetail] = useState<GroupDetail | undefined>();
  const [error, setError] = useState<Message | undefined>();
  const [toast, setToast] = useState<ToastState | undefined>();

  /** Het nummer van de laatste aanvraag. Een nieuwe banner telt ook mee, zodat een laat antwoord hem niet overschrijft (Story_017, AC1). */
  const requestId = useRef(0);

  const feed = useRatingFeed();
  const { show, fail, getCount, clearError, loadMore } = feed;

  const load = useCallback(() => {
    const request = ++requestId.current;
    const finishAvatarLoad = startAvatarLoad();
    setError(undefined);
    getGroupDetail(id, Math.max(FEED_PAGE_SIZE, getCount()))
      .then((loaded) => {
        // De feed telt altijd, ook als er intussen een nieuwe banner is. Anders blijft ze laden.
        if ('page' in loaded.feed) show(loaded.feed.page, [id]);
        else fail(loaded.feed.error);
        if (request !== requestId.current) return;
        const me = loaded.members.find((member) => member.userId === useAuthStore.getState().user?.id);
        if (me !== undefined) finishAvatarLoad({ path: me.avatarUrl, uri: me.avatarUri });
        setDetail(loaded);
      })
      .catch((e: unknown) => {
        if (request === requestId.current) setError(toMessage(e, 'errors.loadFailed'));
      });
  }, [id, startAvatarLoad, getCount, show, fail]);

  /** Probeert alleen de feed opnieuw, want de rest van de groep staat er al. */
  const retryFeed = () => {
    clearError();
    getGroupFeed({ groupIds: [id] }).then((page) => show(page, [id])).catch(fail);
  };

  /** Toont de nieuwe banner, of het icoon als hij weg is. Een aanvraag die nog liep, las misschien de oude en telt niet meer. */
  const showBanner = (banner: StoredPhoto, message: Message) => {
    requestId.current += 1;
    setDetail((current) => (current !== undefined && current.group.id === id ? { ...current, banner } : current));
    setToast({ message, variant: 'success' });
  };

  const bannerPhoto = usePhotoManager({
    onSave: async (uri) => showBanner(await saveGroupBanner(id, uri), { key: 'group.bannerSaved' }),
    onRemove: async () => {
      await removeGroupBanner(id);
      showBanner({}, { key: 'group.bannerRemoved' });
    },
    saveError: 'errors.bannerSave',
    removeError: 'errors.bannerRemove',
  });

  const group = detail?.group;
  const members = detail?.members.map((member) => (member.userId === myUserId ? { ...member, avatarUri: myAvatarUri } : member));

  useFocusEffect(load);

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
          <ScreenHeader title={t('group.header')} onButtonPress={goBack} buttonLabel={t('common.back')} buttonIcon="chevron-back" testID="group-back" />
          <DetailStatus
            isMissing={error.key === 'errors.groupMissing'}
            missingTitle={t('group.notFound')}
            missingText={t('errors.groupMissing')}
            error={error}
            onRetry={load}
            testID="group"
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
          <Stack gap="md">
            <GroupBanner
              onBack={goBack}
              backTestID="group-back"
              uri={detail?.banner.uri}
              accessibilityLabel={group !== undefined ? t('group.bannerLabel', { group: group.name }) : undefined}
              testID="group-banner"
            />
            {group !== undefined && group.createdBy === myUserId && (
              <PhotoManager
                photo={bannerPhoto}
                hasPhoto={detail?.banner.path !== undefined}
                canTakePhoto={canTakePhoto}
                addLabel={t('group.bannerAdd')}
                changeLabel={t('group.bannerChange')}
                removeLabel={t('group.bannerRemove')}
                title={t('group.bannerTitle')}
                hint={t('group.bannerHint')}
                testID="group-banner"
              />
            )}
          </Stack>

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
                  <Text size="xl" weight="bold" accessibilityRole="header">{group.name}</Text>
                  <Text color={colors.textSecondary}>{t(countKey('members', memberCount), { number: memberCount })}</Text>
                </Stack>
                <AvatarStack members={members.map((member) => ({ name: member.username ?? t('common.unknown'), uri: member.avatarUri }))} />
              </Row>

              <Card variant="dashed">
                <Stack gap="md" padding="lg">
                  {/* Past de code niet naast "Kopieer", dan staat de knop eronder. Zo breekt de code niet af (Story_027). */}
                  <CodeRow gap="md" {...(isLargeText ? {} : { justify: 'space-between', wrap: true })}>
                    <Stack>
                      <Text color={colors.textSecondary}>{t('group.inviteWith')}</Text>
                      <Text size="xl" weight="bold" color={colors.accent} testID="group-code">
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
                <Text size="lg" weight="bold" font="display" accessibilityRole="header">{t('group.members')}</Text>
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

              <HomeSection title={t('group.feed')} testID="group-feed">
                <RatingFeed
                  feed={feed}
                  empty={<EmptyState title={t('ratings.noneTitle')} description={t('group.noFeedText')} />}
                  onRetry={retryFeed}
                  onLoadMore={() => loadMore((after) => getGroupFeed({ groupIds: [id] }, { after }))}
                  onOpenRating={openRating}
                  onOpenMap={openInMap}
                />
              </HomeSection>
            </>
          )}
        </Stack>
      </Screen>

      <Toast visible={toast !== undefined} message={toast !== undefined ? t(toast.message) : ''} variant={toast?.variant} testID="group-toast" />
    </Stack>
  );
}

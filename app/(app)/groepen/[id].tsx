import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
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
import { FocusPressable } from '../../../src/components/primitives/FocusPressable';
import { Icon } from '../../../src/components/primitives/Icon';
import { Text } from '../../../src/components/primitives/Text';
import { Card } from '../../../src/components/primitives/Card';
import { EmptyState } from '../../../src/components/primitives/EmptyState';
import { Skeleton } from '../../../src/components/primitives/Skeleton';
import { Toast } from '../../../src/components/primitives/Toast';
import { StyledButton } from '../../../src/components/StyledButton';
import { DetailStatus } from '../../../src/components/DetailStatus';
import { ScreenHeader } from '../../../src/components/ScreenHeader';
import { GroupQrCode } from '../../../src/components/GroupQrCode';
import { GroupBanner } from '../../../src/components/GroupBanner';
import { PopUp } from '../../../src/components/PopUp';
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
 * De code met de QR-code klapt pas open met een knop, en de leden staan in een pop-up. Zo komen de ratings sneller in beeld (Story_028).
 * Alleen de maker ziet de knop om de banner te beheren (Story_017, AC2).
 */
function Groepsdetail({ id }: { id: string }) {
  const goBack = useGoBack(backToGroups);
  const { t } = useLanguage();
  const colors = useColors();
  const isLargeText = useIsLargeText();
  /** Bij grote letters staat "Kopieer" altijd onder de code, en "Toevoegen" onder de titel, anders past de tekst niet (review N53). */
  const WrapRow = isLargeText ? Stack : Row;
  const myUserId = useAuthStore((state) => state.user?.id);

  /** De eigen foto komt uit de store, zodat een net gewijzigde foto hier meteen klopt (Story_016, AC1). */
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
  const startAvatarLoad = useAuthStore((state) => state.startAvatarLoad);

  const [detail, setDetail] = useState<GroupDetail | undefined>();
  const [error, setError] = useState<Message | undefined>();
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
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
  const isCreator = group !== undefined && group.createdBy === myUserId;

  return (
    <Stack flex={1}>
      <Screen padding="lg" showScrollTop>
        <Stack gap="lg">
          <Stack gap="md">
            <GroupBanner
              onBack={goBack}
              backTestID="group-back"
              onEdit={isCreator && !bannerPhoto.isOpen ? bannerPhoto.open : undefined}
              editLabel={t(detail?.banner.path !== undefined ? 'group.bannerChange' : 'group.bannerAdd')}
              uri={detail?.banner.uri}
              accessibilityLabel={group !== undefined ? t('group.bannerLabel', { group: group.name }) : undefined}
              testID="group-banner"
            />
            {isCreator && (
              <PhotoManager
                photo={bannerPhoto}
                hasPhoto={detail?.banner.path !== undefined}
                canTakePhoto={canTakePhoto}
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
              <WrapRow gap="md">
                <Stack flex={isLargeText ? undefined : 1}>
                  <Text size="heading" weight="bold" accessibilityRole="header">{group.name}</Text>
                  <FocusPressable
                    onPress={() => setIsMembersOpen(true)}
                    ringRadius={12}
                    style={styles.members}
                    accessibilityRole="button"
                    accessibilityLabel={t(countKey('members', memberCount), { number: memberCount })}
                    testID="group-members-button"
                  >
                    <Text color={colors.textSecondary} underline>{t(countKey('members', memberCount), { number: memberCount })}</Text>
                    <Icon name="chevron-forward" size={16} color={colors.textSecondary} />
                  </FocusPressable>
                </Stack>
                <StyledButton
                  label={t(isInviteOpen ? 'common.close' : 'group.invite')}
                  accessibilityLabel={t(isInviteOpen ? 'group.inviteClose' : 'group.inviteLabel')}
                  isExpanded={isInviteOpen}
                  size="sm"
                  variant={isInviteOpen ? 'secondary' : 'primary'}
                  onPress={() => setIsInviteOpen(!isInviteOpen)}
                  testID="group-invite-button"
                />
              </WrapRow>

              {isInviteOpen && (
                <Card variant="dashed">
                  <Stack gap="md" padding="md">
                    {/* Past de code niet naast "Kopieer", dan staat de knop eronder. Zo breekt de code niet af (Story_027). */}
                    <WrapRow gap="md" {...(isLargeText ? {} : { justify: 'space-between', wrap: true })}>
                      <Stack>
                        <Text size="sm" color={colors.textSecondary}>{t('group.inviteWith')}</Text>
                        <Text size="heading" weight="bold" color={colors.accent} testID="group-code">
                          {group.inviteCode.split('').join(' ')}
                        </Text>
                      </Stack>
                      <StyledButton label={t('group.copy')} size="sm" onPress={handleCopy} testID="copy-code-button" />
                    </WrapRow>
                    <Row justify="center">
                      <GroupQrCode value={toGroupQrText(group.inviteCode)} groupName={group.name} testID="group-qr" />
                    </Row>
                    <Text size="sm" color={colors.textSecondary}>
                      {t('group.qrInfo')}
                    </Text>
                  </Stack>
                </Card>
              )}

              <PopUp visible={isMembersOpen} title={t('group.members')} onClose={() => setIsMembersOpen(false)} testID="group-members">
                <Stack gap="lg">
                  {members.map((member) => (
                    <MemberRow
                      key={member.userId}
                      member={member}
                      isCreator={member.userId === group.createdBy}
                      isMe={member.userId === myUserId}
                      testID={`member-${member.userId}`}
                    />
                  ))}
                </Stack>
              </PopUp>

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

const styles = StyleSheet.create({
  members: { minHeight: 48, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, paddingRight: 12 },
});

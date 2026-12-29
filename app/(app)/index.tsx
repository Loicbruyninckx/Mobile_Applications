import { useCallback, useRef, useState } from 'react';
import { router } from 'expo-router';
import type { Message } from '../../src/i18n';
import { toMessage } from '../../src/i18n/AppError';
import { useLanguage } from '../../src/hooks/useLanguage';
import { getHomeData } from '../../src/services/homeService';
import { openInMap } from '../../src/services/locationService';
import { FEED_PAGE_SIZE, getGroupFeed } from '../../src/services/feedService';
import { useLeaveAppOnBack } from '../../src/hooks/useGoBack';
import { useLoadOnFocus } from '../../src/hooks/useLoadOnFocus';
import { useRatingFeed } from '../../src/hooks/useRatingFeed';
import { useShowIntroOnce } from '../../src/hooks/useIntro';
import { useRatingToast } from '../../src/hooks/useRatingToast';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Row } from '../../src/components/primitives/Row';
import { Toast } from '../../src/components/primitives/Toast';
import { EmptyState } from '../../src/components/primitives/EmptyState';
import { StyledButton } from '../../src/components/StyledButton';
import { ChoiceChip } from '../../src/components/ChoiceChip';
import { RatingFeed } from '../../src/components/RatingFeed';
import { HomeHeader } from '../../src/components/HomeHeader';
import { HomeSection } from '../../src/components/HomeSection';
import { HomeSkeleton } from '../../src/components/HomeSkeleton';
import { ActiveFriends } from '../../src/components/ActiveFriends';
import { WeekStats } from '../../src/components/WeekStats';
import { TopBeerRow } from '../../src/components/TopBeerRow';
import { HotspotCard } from '../../src/components/HotspotCard';
import { formatDayPart } from '../../src/utils/formatDate';
import type { FeedSource } from '../../src/types/Feed';
import type { HomeData } from '../../src/types/Home';
import { FEED_PERIODS, feedPeriodStart, type FeedPeriod } from '../../src/utils/feedPeriod';
import { openRating } from '../../src/utils/openRating';

/** De groepen en de periode achter de feed. */
function toSource(home: HomeData, period: FeedPeriod): FeedSource {
  return { groupIds: home.groups.map((group) => group.id), since: feedPeriodStart(period, new Date()) };
}

/** Home: wat vrienden deze week dronken en de feed van al je groepen, van altijd of van een kortere periode (Story_022 en Story_029). */
export default function HomeScreen() {
  const { t } = useLanguage();
  const myName = useAuthStore((state) => state.user?.username);
  /** De eigen foto komt altijd uit de store, zodat een net gewijzigde foto overal meteen klopt (Story_016, AC1 en AC3). */
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
  const startAvatarLoad = useAuthStore((state) => state.startAvatarLoad);
  const [data, setData] = useState<HomeData | undefined>();
  const [error, setError] = useState<Message | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const requestId = useRef(0);
  useLeaveAppOnBack();
  useShowIntroOnce();

  const feed = useRatingFeed();
  const { reset, show, fail, getCount, clearError, loadMore } = feed;
  const [period, setPeriod] = useState<FeedPeriod>('all');
  /** Dezelfde keuze, voor antwoorden die later binnenkomen. */
  const latestPeriod = useRef<FeedPeriod>('all');

  const toast = useRatingToast();

  /** Laadt alles opnieuw. Bij trekken begint de feed weer bij het eerste stuk, anders blijft staan wat er al geladen was (Story_022, AC7). */
  const load = useCallback((isPull: boolean) => {
    const id = ++requestId.current;
    const requested = latestPeriod.current;
    setError(undefined);
    if (isPull) setRefreshing(true);

    const finishAvatarLoad = startAvatarLoad();
    getHomeData({
      feedSince: feedPeriodStart(requested, new Date()),
      feedCount: isPull ? FEED_PAGE_SIZE : Math.max(FEED_PAGE_SIZE, getCount()),
    })
      .then((result) => {
        if (id !== requestId.current) return;
        if (result.myAvatar !== undefined) finishAvatarLoad(result.myAvatar);
        setData(result);
        // Koos de gebruiker intussen een andere periode, dan hoort deze feed er niet meer bij.
        if (requested !== latestPeriod.current) return;
        const { groupIds } = toSource(result, requested);
        show({ ratings: result.feed, nextCursor: result.feedCursor }, groupIds, { keepRest: !isPull });
      })
      .catch((e: unknown) => {
        if (id !== requestId.current) return;
        setError(toMessage(e, 'errors.loadFailed'));
        if (requested === latestPeriod.current) fail(e);
      })
      .finally(() => {
        if (id === requestId.current) setRefreshing(false);
      });
  }, [startAvatarLoad, getCount, show, fail]);

  useLoadOnFocus(useCallback(() => load(false), [load]));
  const refresh = useCallback(() => load(true), [load]);

  /** Laadt het eerste stuk van de gekozen feed, na een andere periode of na een fout. */
  const loadFeed = (home: HomeData) => {
    const requested = latestPeriod.current;
    clearError();
    const source = toSource(home, requested);
    getGroupFeed(source)
      .then((page) => {
        if (requested === latestPeriod.current) show(page, source.groupIds);
      })
      .catch((e: unknown) => {
        if (requested === latestPeriod.current) fail(e);
      });
  };

  /** Kiest een periode en maakt de feed leeg, zodat er nooit ratings van de vorige keuze staan (Story_022, AC5). */
  const changePeriod = (home: HomeData, next: FeedPeriod) => {
    if (next === latestPeriod.current) return;
    latestPeriod.current = next;
    setPeriod(next);
    reset();
    loadFeed(home);
  };

  const renderContent = () => {
    if (error !== undefined && data === undefined) {
      return (
        <EmptyState
          title={t('common.somethingWrong')}
          description={t(error)}
          action={<StyledButton label={t('common.retry')} onPress={refresh} testID="feed-retry" />}
        />
      );
    }

    if (data === undefined) return <HomeSkeleton />;

    return (
      <Stack gap="lg">
        {data.activeFriends.length > 0 && <ActiveFriends friends={data.activeFriends} testID="home-active" />}

        <WeekStats stats={data.week} onTopPress={() => router.navigate('/mijn-ratings')} testID="home-week" />

        {data.groups.length === 0 ? (
          <EmptyState
            title={t('home.noGroupTitle')}
            description={t('home.noGroupText')}
            action={<StyledButton label={t('home.toGroups')} onPress={() => router.navigate('/groepen')} testID="feed-to-groups" />}
          />
        ) : (
          <>
            <HomeSection title={t('home.topTitle')} aside={t('home.topAside')} testID="home-tops">
              {data.topBeers.length === 0 ? (
                <EmptyState
                  title={t('home.noTopTitle')}
                  description={t('home.noTopText')}
                />
              ) : (
                <TopBeerRow
                  topBeers={data.topBeers}
                  onOpen={({ beer }) => router.navigate({ pathname: '/topbier/[id]', params: { id: beer.id, since: data.weekStart } })}
                  testID="home-tops"
                />
              )}
            </HomeSection>

            {data.hotspot !== undefined && (
              <HotspotCard
                hotspot={data.hotspot}
                onPress={() => {
                  if (data.hotspot !== undefined) {
                    router.navigate({ pathname: '/cafe/[id]', params: { id: data.hotspot.cafe.id } });
                  }
                }}
                testID="home-hotspot"
              />
            )}

            <HomeSection
              title={t('home.recent')}
              aside={
                <Row gap="sm" scroll>
                  {FEED_PERIODS.map((option) => (
                    <ChoiceChip
                      key={option}
                      label={t(`home.period.${option}`)}
                      variant="accent"
                      selected={period === option}
                      onPress={() => changePeriod(data, option)}
                      testID={`feed-period-${option}`}
                    />
                  ))}
                </Row>
              }
              testID="home-feed"
            >
              <RatingFeed
                feed={feed}
                groups={data.groups}
                empty={
                  <EmptyState
                    title={t(period === 'all' ? 'ratings.noneTitle' : 'home.noPeriodTitle')}
                    description={t(period === 'all' ? 'home.noFeedText' : 'home.noPeriodText')}
                    action={<StyledButton label={t('home.rateBeer')} onPress={() => router.navigate('/toevoegen')} testID="feed-add" />}
                  />
                }
                onRetry={() => loadFeed(data)}
                onLoadMore={() => loadMore((after) => getGroupFeed(toSource(data, period), { after }))}
                onOpenRating={openRating}
                onOpenMap={openInMap}
              />
            </HomeSection>
          </>
        )}
      </Stack>
    );
  };

  return (
    <Stack flex={1}>
      <Screen padding="lg" onRefresh={refresh} refreshing={refreshing} showScrollTop testID="home-screen">
        <Stack gap="lg">
          <HomeHeader dayPart={formatDayPart()} username={myName} avatarUri={myAvatarUri} onAvatarPress={() => router.navigate('/profiel')} />
          {renderContent()}
        </Stack>
      </Screen>

      <Toast
        visible={toast !== undefined}
        message={toast !== undefined ? t(toast.message) : ''}
        emoji={toast?.emoji}
        variant={toast?.variant}
        testID="rating-toast"
      />
    </Stack>
  );
}

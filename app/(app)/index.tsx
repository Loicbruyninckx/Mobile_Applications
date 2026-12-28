import { useCallback, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import type { Message } from '../../src/i18n';
import { toMessage } from '../../src/i18n/AppError';
import { useLanguage } from '../../src/hooks/useLanguage';
import { getHomeData } from '../../src/services/homeService';
import { openInMap } from '../../src/services/locationService';
import { useLoadOnFocus } from '../../src/hooks/useLoadOnFocus';
import { useRatingToast } from '../../src/hooks/useRatingToast';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Screen } from '../../src/components/primitives/Screen';
import { Stack } from '../../src/components/primitives/Stack';
import { Row } from '../../src/components/primitives/Row';
import { Toast } from '../../src/components/primitives/Toast';
import { EmptyState } from '../../src/components/primitives/EmptyState';
import { StyledButton } from '../../src/components/StyledButton';
import { ChoiceChip } from '../../src/components/ChoiceChip';
import { FeedCard } from '../../src/components/FeedCard';
import { HomeHeader } from '../../src/components/HomeHeader';
import { HomeSection } from '../../src/components/HomeSection';
import { HomeSkeleton } from '../../src/components/HomeSkeleton';
import { ActiveFriends } from '../../src/components/ActiveFriends';
import { WeekStats } from '../../src/components/WeekStats';
import { TopBeerCard } from '../../src/components/TopBeerCard';
import { HotspotCard } from '../../src/components/HotspotCard';
import { formatDayPart } from '../../src/utils/formatDate';
import type { HomeData, HomeFeedRating } from '../../src/types/Home';

type GroupFilter = 'all' | string;

export default function HomeScreen() {
  const { t } = useLanguage();
  const myUserId = useAuthStore((state) => state.user?.id);
  const myName = useAuthStore((state) => state.user?.username);
  /** De eigen foto komt altijd uit de store, zodat een net gewijzigde foto overal meteen klopt (Story_016, AC1 en AC3). */
  const myAvatarUri = useAuthStore((state) => state.user?.avatar.uri);
  const startAvatarLoad = useAuthStore((state) => state.startAvatarLoad);
  const [data, setData] = useState<HomeData | undefined>();
  const [error, setError] = useState<Message | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<GroupFilter>('all');
  const requestId = useRef(0);
  const toast = useRatingToast(useCallback(() => setFilter('all'), []));

  const load = useCallback((showSpinner: boolean) => {
    const id = ++requestId.current;
    setError(undefined);
    if (showSpinner) setRefreshing(true);

    const finishAvatarLoad = startAvatarLoad();
    getHomeData()
      .then((result) => {
        if (id !== requestId.current) return;
        if (result.myAvatar !== undefined) finishAvatarLoad(result.myAvatar);
        setData(result);
        setFilter((current) => (current === 'all' || result.groups.some((g) => g.id === current) ? current : 'all'));
      })
      .catch((e: unknown) => {
        if (id !== requestId.current) return;
        setError(toMessage(e, 'errors.loadFailed'));
      })
      .finally(() => {
        if (id === requestId.current) setRefreshing(false);
      });
  }, [startAvatarLoad]);

  useLoadOnFocus(useCallback(() => load(false), [load]));
  const refresh = useCallback(() => load(true), [load]);

  const groupNames = useMemo(() => new Map((data?.groups ?? []).map((group) => [group.id, group.name])), [data]);

  const visibleFeed = useMemo(() => {
    if (data === undefined) return [];
    return filter === 'all' ? data.feed : data.feed.filter((rating) => rating.groupIds.includes(filter));
  }, [data, filter]);

  const groupLabel = (rating: HomeFeedRating): string | undefined => {
    if (filter !== 'all') return undefined;
    return rating.groupIds.flatMap((id) => groupNames.get(id) ?? []).join(', ');
  };

  const renderFeed = (home: HomeData) => {
    if (visibleFeed.length === 0) {
      return (
        <EmptyState
          title={t('ratings.noneTitle')}
          description={t('home.noFeedText')}
          action={<StyledButton label={t('home.rateBeer')} onPress={() => router.navigate('/toevoegen')} testID="feed-add" />}
        />
      );
    }
    return (
      <Stack gap="md">
        {visibleFeed.map((rating) => (
          <FeedCard
            key={rating.id}
            rating={rating}
            imageUri={rating.imageUri}
            avatarUri={rating.userId === myUserId ? myAvatarUri : rating.authorAvatarUri}
            groupLabel={home.groups.length > 1 ? groupLabel(rating) : undefined}
            isMine={rating.userId === myUserId}
            onOpenMap={openInMap}
            testID="feed-card"
          />
        ))}
      </Stack>
    );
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
                <Row gap="md" align="flex-start" scroll>
                  {data.topBeers.map((top) => (
                    <TopBeerCard key={top.beer.id} top={top} testID={`top-beer-${top.rank}`} />
                  ))}
                </Row>
              )}
            </HomeSection>

            {data.hotspot !== undefined && (
              <HotspotCard
                hotspot={data.hotspot}
                onPress={() => {
                  if (data.hotspot !== undefined) {
                    router.push({ pathname: '/groepen/[id]', params: { id: data.hotspot.groupId } });
                  }
                }}
                testID="home-hotspot"
              />
            )}

            <HomeSection
              title={t('home.recent')}
              aside={
                <Row gap="sm" scroll>
                  <ChoiceChip
                    label={t('home.all')}
                    variant="accent"
                    selected={filter === 'all'}
                    onPress={() => setFilter('all')}
                    testID="feed-filter-all"
                  />
                  {data.groups.map((group) => (
                    <ChoiceChip
                      key={group.id}
                      label={group.name}
                      variant="accent"
                      selected={filter === group.id}
                      onPress={() => setFilter(group.id)}
                      testID={`feed-filter-${group.id}`}
                    />
                  ))}
                </Row>
              }
              testID="home-feed"
            >
              {renderFeed(data)}
            </HomeSection>
          </>
        )}
      </Stack>
    );
  };

  return (
    <Stack flex={1}>
      <Screen padding="lg" onRefresh={refresh} refreshing={refreshing} testID="home-screen">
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

import { useRef, useState } from 'react';
import { ScrollView, View, StyleSheet, RefreshControl, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createThemedStyles, useColors, useIsHighContrast } from '../../hooks/useTheme';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { ScrollTopButton } from './ScrollTopButton';
import { Spinner } from './Spinner';

/** Zo ver naar beneden, in pixels, verschijnt de knop om terug naar boven te gaan. */
const SCROLL_TOP_FROM = 400;

interface ScreenProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  scrollable?: boolean;
  /** Zet dit aan op schermen zonder tabbalk. De tabbalk houdt de ruimte onderaan anders zelf vrij. */
  safeAreaBottom?: boolean;
  /** Toont een knop om terug naar boven te gaan, zodra je ver genoeg naar beneden bent. Voor schermen met een lange lijst (Story_029). */
  showScrollTop?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  testID?: string;
}

/**
 * Basis van elk scherm: achtergrond, padding, scrollen en de veilige zones (Story_002, BR-04 en BR-06).
 *
 * De veilige zone zit in een kader rond de inhoud en niet in de scrollinhoud. Zo schuift er bij het
 * scrollen ook niets onder de statusbalk of notch. Zonder veilige zone, zoals meestal op web, is ze 0.
 *
 * Met het toetsenbord open werkt een knop of keuze meteen bij de eerste tik. Een tik ernaast sluit het
 * toetsenbord (review N13).
 */
export function Screen({
  children,
  padding = 'md',
  scrollable = true,
  safeAreaBottom = false,
  showScrollTop = false,
  onRefresh,
  refreshing = false,
  testID,
}: ScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const isHighContrast = useIsHighContrast();
  const pull = usePullToRefresh(onRefresh);
  const insets = useSafeAreaInsets();
  // React verplicht `null` als beginwaarde van een ref naar een element.
  const scroller = useRef<ScrollView>(null);
  const [isFarDown, setIsFarDown] = useState(false);
  const safeArea = { paddingTop: insets.top, paddingBottom: safeAreaBottom ? insets.bottom : 0 };

  if (!scrollable) {
    return (
      <View style={[styles.container, safeArea]}>
        <View style={[styles.container, styles[padding]]} testID={testID}>
          {children}
        </View>
      </View>
    );
  }

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pull.enabled) pull.handlers.onScroll(event);
    if (showScrollTop) setIsFarDown(event.nativeEvent.contentOffset.y > SCROLL_TOP_FROM);
  };

  const webIndicatorHeight = refreshing ? 48 : pull.pullDistance;

  return (
    <View style={[styles.container, safeArea]}>
      <ScrollView
        ref={scroller}
        style={styles.scroll}
        contentContainerStyle={[styles.content, styles[padding]]}
        testID={testID}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh !== undefined && !pull.enabled ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
              // Android zet de pijl standaard op wit. In Wit op zwart is ze dan niet te zien (Story_014).
              progressBackgroundColor={isHighContrast ? colors.background : undefined}
            />
          ) : undefined
        }
        {...(pull.enabled ? pull.handlers : {})}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {pull.enabled && webIndicatorHeight > 0 && (
          <View style={[styles.indicator, { height: webIndicatorHeight }]}>
            <Spinner color={colors.accent} />
          </View>
        )}
        {children}
      </ScrollView>
      {isFarDown && <ScrollTopButton onPress={() => scroller.current?.scrollTo({ y: 0, animated: true })} />}
    </View>
  );
}

const useStyles = createThemedStyles(({ colors }) =>
  StyleSheet.create({
    scroll: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1, backgroundColor: colors.background },
    content: { flexGrow: 1 },
    indicator: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    none: {},
    sm: { padding: 8 },
    md: { padding: 16 },
    lg: { padding: 20 },
  }),
);

import type { ComponentProps } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../../src/hooks/useLanguage';
import type { TranslationKey } from '../../src/i18n';
import { useAuthStore } from '../../src/state/useAuthStore';
import { Nav } from '../../src/components/primitives/Nav';
import { NavItem } from '../../src/components/primitives/NavItem';
import { Screen } from '../../src/components/primitives/Screen';
import { Spinner } from '../../src/components/primitives/Spinner';
import type { IconName } from '../../src/components/primitives/Icon';
import { useColors } from '../../src/hooks/useTheme';
import { TAB_BACK_BEHAVIOR } from '../../src/utils/backNavigation';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

interface TabConfig {
  name: string;
  label: TranslationKey;
  icon: IconName;
  activeIcon: IconName;
  variant?: 'default' | 'fab';
}

const TABS: TabConfig[] = [
  { name: 'index', label: 'tabs.home', icon: 'home-outline', activeIcon: 'home' },
  { name: 'mijn-ratings', label: 'tabs.ratings', icon: 'star-outline', activeIcon: 'star' },
  { name: 'toevoegen', label: 'tabs.add', icon: 'add', activeIcon: 'add', variant: 'fab' },
  { name: 'groepen', label: 'tabs.groups', icon: 'people-outline', activeIcon: 'people' },
  { name: 'profiel', label: 'tabs.profile', icon: 'person-outline', activeIcon: 'person' },
];

/** Schermen die geen tab zijn, met de tab die dan actief blijft (Story_014, AC1). */
const PARENT_TABS: Partial<Record<string, string>> = {
  instellingen: 'profiel',
  'cafe/[id]': 'index',
  'details/[id]': 'index',
  'topbier/[id]': 'index',
};

/** Schermen zonder tabbalk: de uitleg heeft haar eigen knoppen (Story_026). */
const WITHOUT_TAB_BAR = ['uitleg'];

function TabBar({ state, navigation }: TabBarProps) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const routeName = state.routes[state.index]?.name ?? '';
  if (WITHOUT_TAB_BAR.includes(routeName)) return undefined;
  const activeName = PARENT_TABS[routeName] ?? routeName;

  return (
    <Nav bottomInset={insets.bottom} testID="tab-bar">
      {TABS.map((tab) => {
        const active = tab.name === activeName;
        return (
          <NavItem
            key={tab.name}
            label={t(tab.label)}
            icon={active ? tab.activeIcon : tab.icon}
            active={active}
            variant={tab.variant}
            onPress={() => navigation.navigate(tab.name)}
            testID={`tab-${tab.name}`}
          />
        );
      })}
    </Nav>
  );
}

export default function AppLayout() {
  const { t } = useLanguage();
  const colors = useColors();
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return (
      <Screen padding="lg" safeAreaBottom>
        <Spinner color={colors.accent} />
      </Screen>
    );
  }

  if (!isAuthenticated) return <Redirect href="/login" />;

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      backBehavior={TAB_BACK_BEHAVIOR}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: t(tab.label) }} />
      ))}
    </Tabs>
  );
}

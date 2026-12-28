import { type CommonNavigationAction, CommonActions, TabActions, type TabActionType, type TabNavigationState, TabRouter, type ParamListBase } from '@react-navigation/routers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { goBackOr, leaveApp, onAndroidBack, TAB_BACK_BEHAVIOR } from '../../src/utils/backNavigation';

/**
 * De echte `TabRouter` van de app met de echte terugfuncties. Alleen expo-router en react-native zijn nagebootst,
 * want Cypress ziet de Android-knop niet (review N68).
 */
const device = vi.hoisted(() => {
  const listeners: (() => boolean)[] = [];
  return { listeners, exitApp: vi.fn(), router: { canGoBack: vi.fn(), back: vi.fn(), replace: vi.fn() } };
});
vi.mock('expo-router', () => ({ router: device.router }));
vi.mock('react-native', () => ({
  BackHandler: {
    exitApp: device.exitApp,
    addEventListener: (_: string, listener: () => boolean) => {
      device.listeners.push(listener);
      return { remove: () => device.listeners.splice(device.listeners.indexOf(listener), 1) };
    },
  },
}));

const SCREENS = ['index', 'mijn-ratings', 'toevoegen', 'groepen', 'profiel', 'cafe/[id]', 'details/[id]', 'instellingen', 'topbier/[id]'];
const HOME = 'index';
/** Schermen met een eigen terugknop, met het scherm dat opent als er geen vorig is. */
const PARENTS: Partial<Record<string, '/' | '/profiel'>> = { 'cafe/[id]': '/', 'details/[id]': '/', 'topbier/[id]': '/', instellingen: '/profiel' };
const PATHS: Partial<Record<string, string>> = { '/': HOME, '/profiel': 'profiel' };

/** Zoals expo-router: een ander id in de link is een ander scherm. */
const getId = ({ params }: { params?: Record<string, unknown> }) => String(params?.id ?? '');
const options = { routeNames: SCREENS, routeParamList: {}, routeGetIdList: Object.fromEntries(SCREENS.map((name) => [name, getId])) };

/** Speelt een toestel na dat de app opent op dit scherm. */
function openAppOn(name: string, id?: string) {
  const router = TabRouter({ backBehavior: TAB_BACK_BEHAVIOR });
  let state: TabNavigationState<ParamListBase> = router.getRehydratedState({ routes: [{ name, params: { id } }] }, options);
  let stopListening: (() => void) | undefined;

  const dispatch = (action: CommonNavigationAction | TabActionType) => {
    const next = router.getStateForAction(state, action, options);
    if (next === null) return false;
    state = router.getRehydratedState(next, options);
    focus();
    return true;
  };
  const current = () => state.routes[state.index];
  /** Wat het scherm in beeld met de Android-knop doet. Zonder eigen functie doet React Navigation het gewone. */
  const focus = () => {
    stopListening?.();
    const parent = PARENTS[current().name];
    if (current().name === HOME) stopListening = onAndroidBack(leaveApp);
    else if (parent !== undefined) stopListening = onAndroidBack(() => goBackOr(parent));
    else stopListening = undefined;
  };
  device.router.canGoBack.mockImplementation(() => state.history.length > 1);
  device.router.back.mockImplementation(() => dispatch(CommonActions.goBack()));
  device.router.replace.mockImplementation((path: string) => dispatch(TabActions.jumpTo(PATHS[path] ?? path)));
  focus();

  const where = () => {
    const { name: screen, params } = current();
    const idInLink = params !== undefined && 'id' in params ? params.id : undefined;
    return idInLink !== undefined ? screen.replace('[id]', String(idInLink)) : screen;
  };
  return {
    where,
    open: (screen: string, screenId?: string) => {
      dispatch(CommonActions.navigate(screen, screenId !== undefined ? { id: screenId } : undefined));
    },
    /** Drukt op de Android-terugknop en geeft het scherm dat volgt, of 'weg' als de app sluit. */
    back: () => {
      const listener = device.listeners.at(-1);
      if (listener !== undefined) listener();
      else if (!dispatch(CommonActions.goBack())) return 'weg';
      return device.exitApp.mock.calls.length > 0 ? 'weg' : where();
    },
  };
}

beforeEach(() => {
  device.listeners.length = 0;
  vi.clearAllMocks();
});

describe('De Android-terugknop (review N68)', () => {
  it('(a) Profiel, Instellingen, terug, terug: eerst Profiel, dan Home, dan weg', () => {
    const app = openAppOn(HOME);
    app.open('profiel');
    app.open('instellingen');
    expect([app.back(), app.back(), app.back()]).toEqual(['profiel', HOME, 'weg']);
  });

  it('(b) het café van de hotspot, dan de tab Home: terug verlaat de app', () => {
    const app = openAppOn(HOME);
    app.open('cafe/[id]', 'kroeg');
    app.open(HOME);
    expect(app.back()).toBe('weg');
  });

  it('(c) na het posten of sluiten opent terug het lege formulier niet meer', () => {
    const app = openAppOn(HOME);
    app.open('toevoegen');
    app.open(HOME);
    expect(app.back()).toBe('weg');
  });

  it('(c) ook niet via een ander scherm na het posten', () => {
    const app = openAppOn('toevoegen');
    app.open(HOME);
    app.open('groepen');
    app.open('details/[id]', '1');
    expect([app.back(), app.back(), app.back()]).toEqual(['groepen', HOME, 'weg']);
  });

  it('een link rechtstreeks: terug gaat naar het bovenliggende scherm en daarna niet meer terug naar de link', () => {
    const settings = openAppOn('instellingen');
    expect(settings.back()).toBe('profiel');
    const cafe = openAppOn('cafe/[id]', 'kroeg');
    expect([cafe.back(), cafe.back()]).toEqual([HOME, 'weg']);
  });

  it('is het scherm uit beeld, dan luistert het niet meer', () => {
    const app = openAppOn(HOME);
    app.open('cafe/[id]', 'kroeg');
    expect(device.listeners).toHaveLength(1);
    app.open('groepen');
    expect(device.listeners).toHaveLength(0);
  });
});

describe('Terug vanaf een rating (Story_023 AC4 en AC5, Story_024 AC4)', () => {
  it('Home, topbier, detail: terug gaat eerst naar het bier en dan naar Home', () => {
    const app = openAppOn(HOME);
    app.open('topbier/[id]', 'duvel');
    app.open('details/[id]', '1');
    expect(app.where()).toBe('details/1');
    expect([app.back(), app.back(), app.back()]).toEqual(['topbier/duvel', HOME, 'weg']);
  });

  it('twee ratings na elkaar: elke keer terug naar de lijst, nooit naar de vorige rating', () => {
    const app = openAppOn(HOME);
    app.open('cafe/[id]', 'kroeg');
    app.open('details/[id]', '1');
    expect(app.back()).toBe('cafe/kroeg');
    app.open('details/[id]', '2');
    expect(app.where()).toBe('details/2');
    expect([app.back(), app.back(), app.back()]).toEqual(['cafe/kroeg', HOME, 'weg']);
  });

  it('een tweede rating via een andere tab vervangt de eerste, zonder lus', () => {
    const app = openAppOn(HOME);
    app.open('details/[id]', '1');
    app.open('mijn-ratings');
    app.open('details/[id]', '2');
    expect([app.back(), app.back(), app.back()]).toEqual(['mijn-ratings', HOME, 'weg']);
  });

  it('een link naar een rating: terug gaat naar Home', () => {
    expect(openAppOn('details/[id]', '1').back()).toBe(HOME);
  });
});

import { Platform } from 'react-native';

interface KeyEvent {
  key: string;
  repeat: boolean;
  preventDefault: () => void;
}

/**
 * Laat de spatiebalk op web hetzelfde doen als een tik, voor een keuzevakje of keuzerondje (Story_012, AC6, review N46).
 * React Native Web doet dat alleen voor knoppen. Enter werkt al.
 * Geeft props om op een `Pressable` te zetten. Op native zijn die leeg.
 * `preventDefault` houdt tegen dat de pagina scrolt. De toets ingedrukt houden telt als één keer.
 */
export function spacebarPress(onPress: () => void) {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (event: KeyEvent) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) onPress();
    },
  };
}

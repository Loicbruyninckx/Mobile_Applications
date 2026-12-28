import { Platform } from 'react-native';

interface KeyEvent {
  key: string;
  currentTarget: unknown;
  preventDefault: () => void;
}

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/**
 * Laat de pijltjestoetsen op web de vorige of volgende keuze in een groep kiezen, zoals in elke browser (Story_014, AC8).
 * Na de laatste keuze volgt de eerste. De focus gaat mee. Zonder keuze begint het bij het begin of het einde.
 * Geeft props om op de groep met rol `radiogroup` te zetten. Op native zijn die leeg.
 */
export function radioKeys<T>(values: T[], selected: T | undefined, onSelect: (value: T) => void) {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (event: KeyEvent) => {
      const step = STEPS[event.key];
      if (step === undefined) return;
      event.preventDefault();
      const current = values.findIndex((value) => value === selected);
      const start = current === -1 && step === -1 ? 0 : current;
      const next = (start + step + values.length) % values.length;
      onSelect(values[next]);
      if (event.currentTarget instanceof HTMLElement) {
        event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
      }
    },
  };
}

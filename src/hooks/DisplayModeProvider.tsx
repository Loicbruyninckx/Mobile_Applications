import { useEffect, useMemo, useState } from 'react';
import { applyDisplayModeToPage, readDisplayMode, saveDisplayMode } from '../services/displayService';
import { palettes, type DisplayMode } from '../theme/colors';
import { DisplayModeContext } from './useTheme';

/**
 * Houdt de gekozen weergave bij voor de hele app en bewaart ze op het toestel (Story_014, BR-48).
 * De bewaarde keuze wordt gelezen vóór het eerste scherm, zodat de app niet eerst in Normaal flitst.
 * De opbouw blijft gelijk bij een andere keuze, dus ingevulde velden blijven staan.
 */
export function DisplayModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<DisplayMode>(readDisplayMode);

  useEffect(() => applyDisplayModeToPage(mode, palettes[mode].background), [mode]);

  const value = useMemo(
    () => ({
      mode,
      setMode: (newMode: DisplayMode) => {
        setMode(newMode);
        saveDisplayMode(newMode);
      },
    }),
    [mode],
  );

  return <DisplayModeContext.Provider value={value}>{children}</DisplayModeContext.Provider>;
}

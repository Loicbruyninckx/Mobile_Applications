import { createContext, useContext, useMemo, useState } from 'react';
import type { JoinGroupResult } from '../types/Group';

interface JoinResultValue {
  joinResult?: JoinGroupResult;
  setJoinResult: (result: JoinGroupResult | undefined) => void;
}

const JoinResultContext = createContext<JoinResultValue | undefined>(undefined);

/**
 * Laat het scanscherm zijn resultaat doorgeven aan Groepen, dat de melding toont (Story_006, AC3).
 * Dit gaat niet via de parameters van expo-router: die maakt van een gewiste parameter de tekst "undefined".
 */
export function JoinResultProvider({ children }: { children: React.ReactNode }) {
  const [joinResult, setJoinResult] = useState<JoinGroupResult | undefined>();
  const value = useMemo(() => ({ joinResult, setJoinResult }), [joinResult]);
  return <JoinResultContext.Provider value={value}>{children}</JoinResultContext.Provider>;
}

/** Leest of zet het resultaat van een scan (Story_006, AC3). Werkt alleen binnen `JoinResultProvider`. */
export function useJoinResult(): JoinResultValue {
  const value = useContext(JoinResultContext);
  if (value === undefined) throw new Error('useJoinResult hoort binnen JoinResultProvider.');
  return value;
}

import { createContext, useContext, useEffect, useState } from 'react';
import { useNetworkState } from 'expo-network';
import { isOffline as checkOffline, isOfflineState } from '../services/networkService';

const RECHECK_MS = 2000;

interface NetworkStatus {
  isOffline: boolean;
  /** Gaat met 1 omhoog telkens als de verbinding terugkomt. */
  reconnectCount: number;
}

const INITIAL_STATUS: NetworkStatus = { isOffline: false, reconnectCount: 0 };

const NetworkContext = createContext<NetworkStatus>(INITIAL_STATUS);

/** Past de status aan. Blijft de verbinding gelijk, dan verandert er niets en laadt er ook niets opnieuw (Story_007, AC2). */
function updateStatus(current: NetworkStatus, isOffline: boolean): NetworkStatus {
  if (current.isOffline === isOffline) return current;
  return { isOffline, reconnectCount: isOffline ? current.reconnectCount : current.reconnectCount + 1 };
}

/**
 * Volgt de verbinding op één plaats, voor de balk en voor het herladen (Story_007, AC1 tot AC3).
 *
 * Android geeft tijdens een melding soms nog de oude status, en stuurt daarna geen nieuwe. Daarom
 * kijkt de app na elke melding nog eens, en zolang ze offline is om de `RECHECK_MS`. Zo blijft de balk niet hangen.
 */
export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const networkState = useNetworkState();
  const [status, setStatus] = useState(INITIAL_STATUS);

  useEffect(() => {
    let isActive = true;
    let timer: ReturnType<typeof setTimeout>;

    const recheckLater = () => {
      timer = setTimeout(async () => {
        const isOffline = await checkOffline();
        if (!isActive) return;
        setStatus((current) => updateStatus(current, isOffline));
        if (isOffline) recheckLater();
      }, RECHECK_MS);
    };

    setStatus((current) => updateStatus(current, isOfflineState(networkState)));
    recheckLater();

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [networkState]);

  return <NetworkContext.Provider value={status}>{children}</NetworkContext.Provider>;
}

/** Geeft de verbinding van dit moment (Story_007). Werkt op web en native, binnen `NetworkProvider`. */
export function useNetwork(): NetworkStatus {
  return useContext(NetworkContext);
}

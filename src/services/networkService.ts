import { getNetworkStateAsync, type NetworkState } from 'expo-network';

/**
 * Zegt of een status van expo-network "geen internet" betekent (Story_007, AC1 en AC3).
 * Een onbekende status, zoals bij het opstarten, telt niet als offline.
 */
export function isOfflineState(state: NetworkState): boolean {
  return state.isInternetReachable === false;
}

/** Vraagt nu op of het toestel zonder internet zit (Story_007). Lukt dat niet, dan is de status onbekend en dus niet offline. */
export async function isOffline(): Promise<boolean> {
  try {
    return isOfflineState(await getNetworkStateAsync());
  } catch {
    return false;
  }
}

import { Platform } from 'react-native';
import { Camera } from 'expo-camera';
import type { CameraAccess } from '../types/Camera';

/** Scannen bestaat alleen in de Android-app (Story_006, BR-22, BR-40). */
export const canScanQrCode = Platform.OS === 'android';

/**
 * Vraagt toestemming voor de camera, of geeft het bestaande antwoord terug (Story_006, AC8).
 * Roep dit pas op als de scanner opent. Lukt het vragen niet, dan telt dat als een weigering die je opnieuw kan proberen.
 */
export async function requestCameraAccess(): Promise<CameraAccess> {
  try {
    const { granted, canAskAgain } = await Camera.requestCameraPermissionsAsync();
    return granted ? { kind: 'granted' } : { kind: 'denied', canAskAgain };
  } catch {
    return { kind: 'denied', canAskAgain: true };
  }
}

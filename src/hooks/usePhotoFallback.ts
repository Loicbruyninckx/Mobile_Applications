import { useState } from 'react';

interface PhotoFallback {
  uri?: string;
  onError: () => void;
}

/**
 * Geeft de link van een foto terug tot het laden mislukt, bijvoorbeeld omdat de link vervallen is.
 * Daarna is `uri` leeg en toont de kaart zich alsof er geen foto is (Story_003, AC10). Een nieuwe link krijgt een nieuwe kans.
 */
export function usePhotoFallback(uri: string | undefined): PhotoFallback {
  const [failedUri, setFailedUri] = useState<string | undefined>();
  return { uri: uri !== failedUri ? uri : undefined, onError: () => setFailedUri(uri) };
}

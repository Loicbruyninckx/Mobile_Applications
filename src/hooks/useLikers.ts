import { useCallback } from 'react';
import { getLikers } from '../services/likeService';
import { useAuthStore } from '../state/useAuthStore';
import { useLikeStore } from '../state/useLikeStore';
import type { Liker } from '../types/Like';
import { useDetail } from './useDetail';

/**
 * Laadt wie een rating leuk vindt (Story_025, AC4). Jezelf staat apart in `me`, en komt uit de store:
 * zo klopt de lijst meteen als je je like geeft of weghaalt.
 */
export function useLikers(ratingId: string) {
  const user = useAuthStore((state) => state.user);
  const isMine = useLikeStore((state) => state.likes[ratingId]?.isMine ?? false);
  const loadLikes = useLikeStore((state) => state.load);

  const load = useCallback(() => {
    // Ook het aantal opnieuw, zodat het klopt met de lijst.
    void loadLikes([ratingId]);
    return getLikers(ratingId);
  }, [ratingId, loadLikes]);
  const { detail, error, retry } = useDetail(load, 'errors.likersLoad');

  const me: Liker | undefined = isMine && user !== undefined ? { userId: user.id, name: user.username, avatarUri: user.avatar.uri } : undefined;
  return { me, others: detail?.filter((liker) => liker.userId !== user?.id), error, retry };
}

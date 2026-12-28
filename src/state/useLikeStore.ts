import { create } from 'zustand';
import type { Message } from '../i18n';
import { toMessage } from '../i18n/AppError';
import { getLikes, LIKE_BATCH_SIZE, saveLike } from '../services/likeService';
import type { RatingLikes } from '../types/Like';
import { useAuthStore } from './useAuthStore';

export interface LikeState extends RatingLikes {
  /** Het bewaren van de laatste tik mislukte. */
  error?: Message;
}

interface LikeStoreState {
  /** De likes per rating-id. Ontbreekt een rating, dan zijn haar likes niet gekend en staat er geen hartje (BR-87). */
  likes: Partial<Record<string, LikeState>>;
  /** Laadt de likes van deze ratings. Een fout blijft stil: wat er stond, blijft staan. */
  load: (ratingIds: string[]) => Promise<void>;
  /** Geeft een like of haalt hem weg. Doet niets zolang de vorige tik op deze rating nog bewaard wordt (AC2). */
  toggle: (ratingId: string) => Promise<void>;
}

/** Het nummer van de laatste actie per rating. Een antwoord op een oudere actie telt niet meer. */
const latestAction = new Map<string, number>();
/** De ratings waarvan een tik nog bewaard wordt. */
const saving = new Set<string>();
let actionCount = 0;

/** Begint een actie op deze ratings en geeft een functie die zegt of ze voor een rating nog de laatste is. */
function startAction(ratingIds: string[]): (ratingId: string) => boolean {
  const action = ++actionCount;
  ratingIds.forEach((id) => latestAction.set(id, action));
  return (id) => latestAction.get(id) === action;
}

/**
 * De likes van elke rating die de app toont (Story_025). De feeds en het detailscherm lezen dezelfde store,
 * dus een like staat overal meteen goed, ook als je teruggaat.
 */
export const useLikeStore = create<LikeStoreState>((set, get) => ({
  likes: {},

  load: async (ratingIds) => {
    const isLatest = startAction(ratingIds);
    const batches = Array.from({ length: Math.ceil(ratingIds.length / LIKE_BATCH_SIZE) }, (_, index) =>
      ratingIds.slice(index * LIKE_BATCH_SIZE, (index + 1) * LIKE_BATCH_SIZE),
    );
    await Promise.all(
      batches.map(async (batch) => {
        try {
          const loaded = await getLikes(batch);
          // Een net gezet hartje blijft staan: een vraag van vóór het bewaren kent die like misschien nog niet.
          const usable = [...loaded].filter(([id]) => isLatest(id) && !saving.has(id));
          set(({ likes }) => ({ likes: { ...likes, ...Object.fromEntries(usable) } }));
        } catch {
          // Geen likes is geen fout voor de gebruiker (BR-87), bijvoorbeeld zolang 009_likes.sql niet uitgevoerd is.
        }
      }),
    );
  },

  toggle: async (ratingId) => {
    const before = get().likes[ratingId];
    if (before === undefined || saving.has(ratingId)) return;

    const userId = useAuthStore.getState().user?.id;
    const isMine = !before.isMine;
    saving.add(ratingId);
    startAction([ratingId]);
    const show = (state: LikeState) => set(({ likes }) => ({ likes: { ...likes, [ratingId]: state } }));
    show({ count: Math.max(0, before.count + (isMine ? 1 : -1)), isMine });

    let error: Message | undefined;
    try {
      await saveLike(ratingId, isMine);
    } catch (e) {
      error = toMessage(e, 'errors.likeSave');
    }
    // Logde intussen iemand anders in, dan is de store al leeg en hoort dit antwoord nergens meer bij.
    if (useAuthStore.getState().user?.id !== userId) return;
    saving.delete(ratingId);
    // Nu pas telt een vraag die tijdens het bewaren begon niet meer mee.
    startAction([ratingId]);
    if (error !== undefined) show({ count: before.count, isMine: before.isMine, error });
  },
}));

// Een ander account op hetzelfde toestel ziet nooit de hartjes van het vorige.
useAuthStore.subscribe((state, previous) => {
  if (state.user?.id === previous.user?.id) return;
  latestAction.clear();
  saving.clear();
  useLikeStore.setState({ likes: {} });
});

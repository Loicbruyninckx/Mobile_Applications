import { useCallback, useMemo, useRef, useState } from 'react';
import type { Message } from '../i18n';
import { toMessage } from '../i18n/AppError';
import type { FeedCursor, FeedPage } from '../types/Feed';
import { appendPage, hasSameGroups, mergeRefreshed } from '../utils/feedPages';

export interface RatingFeedState {
  /** Undefined zolang er nog niets geladen is. */
  page?: FeedPage;
  /** Het eerste stuk laden mislukte, en er staat nog niets. */
  error?: Message;
  isLoadingMore: boolean;
  moreError?: Message;
}

export interface RatingFeedControls extends RatingFeedState {
  /** Maakt de feed leeg voor een andere keuze. Late antwoorden van de vorige tellen dan niet meer (AC5). */
  reset: () => void;
  /**
   * Toont een ververst begin van de feed van deze groepen. Wat daarna al geladen was, blijft staan (AC7),
   * behalve met `keepRest: false` of als de groepen anders zijn: de oude lijst kent de ratings van een nieuwe groep niet (review N69).
   */
  show: (page: FeedPage, groupIds: string[], options?: { keepRest?: boolean }) => void;
  /** Meldt dat het begin niet geladen is. Staat er al een lijst, dan blijft die gewoon staan. */
  fail: (error: unknown) => void;
  clearError: () => void;
  /** Hoeveel ratings er nu staan, ook in een callback die al even bestaat. */
  getCount: () => number;
  /** Haalt het volgende stuk op en zet het achteraan (AC3 en AC4). */
  loadMore: (loadPage: (after: FeedCursor) => Promise<FeedPage>) => Promise<void>;
}

const EMPTY: RatingFeedState = { isLoadingMore: false };

/**
 * De toestand van een feed die per stuk laadt (Story_022). Home, het groepsdetail en het café gebruiken dezelfde.
 * De functies zijn stabiel. Het laden van het eerste stuk doet het scherm zelf, want dat hoort vaak bij een grotere aanvraag.
 */
export function useRatingFeed(): RatingFeedControls {
  const [state, setState] = useState<RatingFeedState>(EMPTY);
  /** Dezelfde toestand, voor antwoorden die later binnenkomen. */
  const latest = useRef<RatingFeedState>(EMPTY);
  /** Het nummer van de keuze. `reset` verhoogt het. */
  const choice = useRef(0);
  /** De groepen achter de lijst die er staat. */
  const latestGroupIds = useRef<string[]>([]);

  const update = useCallback((next: RatingFeedState) => {
    latest.current = next;
    setState(next);
  }, []);

  const controls = useMemo(
    () => ({
      reset: () => {
        choice.current += 1;
        update(EMPTY);
      },
      show: (page: FeedPage, groupIds: string[], { keepRest = true } = {}) => {
        const isSameFeed = hasSameGroups(latestGroupIds.current, groupIds);
        latestGroupIds.current = groupIds;
        if (!isSameFeed) {
          // Een volgend stuk dat nog onderweg is, hoort bij de vorige groepen.
          choice.current += 1;
          update({ page, isLoadingMore: false });
          return;
        }
        const { page: current, isLoadingMore, moreError } = latest.current;
        update({ page: keepRest ? mergeRefreshed(current, page) : page, isLoadingMore, moreError: keepRest ? moreError : undefined });
      },
      fail: (error: unknown) => {
        if (latest.current.page === undefined) update({ ...latest.current, error: toMessage(error, 'errors.feedLoad') });
      },
      clearError: () => update({ ...latest.current, error: undefined }),
      getCount: () => latest.current.page?.ratings.length ?? 0,
      loadMore: async (loadPage: (after: FeedCursor) => Promise<FeedPage>) => {
        const after = latest.current.page?.nextCursor;
        if (after === undefined || latest.current.isLoadingMore) return;
        const request = choice.current;
        update({ ...latest.current, isLoadingMore: true, moreError: undefined });
        try {
          const next = await loadPage(after);
          if (request !== choice.current) return;
          const { page } = latest.current;
          // Is het einde van de lijst intussen anders, dan past dit stuk er niet meer achter.
          const fits = page !== undefined && page.nextCursor?.id === after.id;
          update({ page: fits ? appendPage(page, next) : page, isLoadingMore: false });
        } catch (e) {
          if (request === choice.current) update({ ...latest.current, isLoadingMore: false, moreError: toMessage(e, 'errors.feedLoad') });
        }
      },
    }),
    [update],
  );

  return useMemo(() => ({ ...state, ...controls }), [state, controls]);
}

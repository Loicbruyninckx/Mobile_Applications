const DAY = 24 * 60 * 60 * 1000;

/** De keuzes boven de feed op Home, in de volgorde van het scherm (Story_029). */
export const FEED_PERIODS = ['all', 'day', 'week', 'month', 'year'] as const;
export type FeedPeriod = (typeof FEED_PERIODS)[number];

const DAYS: Record<Exclude<FeedPeriod, 'all'>, number> = { day: 1, week: 7, month: 30, year: 365 };

/** Vanaf wanneer ratings tellen, teruggeteld vanaf nu. Undefined is zonder grens. */
export function feedPeriodStart(period: FeedPeriod, now: Date): Date | undefined {
  return period === 'all' ? undefined : new Date(now.getTime() - DAYS[period] * DAY);
}

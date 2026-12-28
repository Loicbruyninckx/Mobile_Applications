const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;

/** Het begin van "deze week" op Home: precies 7 dagen geleden. */
export function weekStartOf(now: Date): Date {
  return new Date(now.getTime() - WEEK);
}

/**
 * Het begin van de periode voor de lijst achter een topper (Story_024, BR-81).
 * Home geeft zijn eigen begin mee, zodat de lijst dezelfde ratings telt als de kaart, ook als Home al even openstaat.
 * Een begin dat ontbreekt, ongeldig is of meer dan een dag afwijkt, komt van een oude of getypte link. Dan geldt nu min 7 dagen (AC3).
 */
export function topBeerPeriodStart(since: string | undefined, now: Date): Date {
  const start = weekStartOf(now);
  const given = new Date(since ?? '');
  return Math.abs(start.getTime() - given.getTime()) <= DAY ? given : start;
}

export const TESTGROEP_CODE = 'TEST01';
export const TEST_BEER_NAME = 'Testbier';
export const TEST_CAFE_NAME = 'Testcafé';

export const RATE_REVIEW = 'E2E-test review';
export const FEED_REVIEW = 'E2E-feed rating';

export const NEW_BEER_REVIEW = 'E2E-rating met nieuw bier';

export const E2E_REVIEWS = [RATE_REVIEW, FEED_REVIEW, NEW_BEER_REVIEW];

/** De groep die een test via de app maakt. `deleteE2eGroups` verwijdert groepen van test1 met precies deze naam. */
export const E2E_GROUP_NAME = 'E2E-groep';

export const SHARED_PHOTO_REVIEW = 'E2E-foto gedeeld';
export const PRIVATE_PHOTO_REVIEW = 'E2E-foto zonder groep';
export const PLANTED_PHOTO_REVIEW = 'E2E-foto van iemand anders';
export const OFFLINE_REVIEW = 'E2E-foto zonder internet';
export const PHOTO_REVIEWS = [SHARED_PHOTO_REVIEW, PRIVATE_PHOTO_REVIEW, PLANTED_PHOTO_REVIEW, OFFLINE_REVIEW];

export const LOCATION_FORM_REVIEW = 'E2E-locatie via formulier';
export const LOCATION_SHARED_REVIEW = 'E2E-locatie gedeeld';
export const LOCATION_PRIVATE_REVIEW = 'E2E-locatie zonder groep';
export const LOCATION_OLD_REVIEW = 'E2E-locatie leeg';
export const LOCATION_CHECK_REVIEW = 'E2E-locatie check';
export const LOCATION_REVIEWS = [
  LOCATION_FORM_REVIEW,
  LOCATION_SHARED_REVIEW,
  LOCATION_PRIVATE_REVIEW,
  LOCATION_OLD_REVIEW,
  LOCATION_CHECK_REVIEW,
];

/** De kolommen van 003_rating_location.sql, zoals een test ze zelf invult (Story_005). */
export interface LocationColumns {
  photo_url?: string;
  latitude?: number;
  longitude?: number;
  location_label?: string;
}

/** Wat Supabase antwoordt als een account een foto met het juiste pad opvraagt (Story_003, AC3 en AC4). */
export interface PhotoAccess {
  signedUrl: boolean;
  download: boolean;
}

/** De naam van een testaccount in `profiles` en in de metadata van Supabase Auth (Story_008). */
export interface StoredUsername {
  profile: string;
  metadata: string;
}

/** Een account dat een test zelf registreert en daarna weer verwijdert (Story_009). */
export interface ThrowawayAccount {
  email: string;
  password: string;
  username: string;
}

/** De groep van `photo-banner-database.cy.ts`, met de code om lid te worden (Story_017). */
export interface E2eGroup {
  id: string;
  code: string;
}

/** Wat `photo-banner-database.cy.ts` vooraf las. Een veld dat ontbreekt, is niet gelezen en wordt dus niet gewijzigd. */
export interface PhotoTestStart {
  avatars?: { test1: string; test2: string };
  wasMember?: boolean;
  /** Paden in de map van test1 die tijdens de test ontstonden. */
  seenPaths: string[];
}

/** Een groep nadat de maker zijn account verwijderde (Story_017, AC6). */
export interface HandedOverGroup {
  bannerBefore: string;
  bannerAfter: string;
  /** test1 is de nieuwe maker. */
  isTest1Creator: boolean;
}

export interface TestContext {
  groupId: string;
  test1Id: string;
  test2Id: string;
}

import { envValue } from '../support/env';
import { pickPhotoWith } from '../support/photo';
import { expectPhotoLoaded, get } from '../support/storedPhotos';
import type { E2eGroup, HandedOverGroup, PhotoTestStart, TestContext, ThrowawayAccount } from '../support/testData';

/**
 * Test de profielfoto (Story_016) en de banner (Story_017) met de echte Supabase.
 * test1 is de maker. test2 is eerst buitenstaander, dan lid en dan weer buitenstaander. De tests bouwen op elkaar voort.
 * De profielfoto's die er vooraf stonden, blijven bestaan en komen achteraf terug. De testgroep en alle testfoto's gaan weg.
 * De tests met "(008)" slaan zichzelf over zolang 008_group_banner.sql niet uitgevoerd is.
 */
describe('Wie ziet een profielfoto en een banner? (echte database)', () => {
  const NO_ACCESS = { signedUrl: false, download: false };
  const FULL_ACCESS = { signedUrl: true, download: true };
  let context: TestContext;
  let group: E2eGroup;
  let has008 = false;
  /** undefined zolang het niet gelezen is: dan wijzigt het opruimen niets (review N65). */
  let wasMember: boolean | undefined;
  let originalAvatars: { test1: string; test2: string } | undefined;
  /** Het account van de overdrachttest. `afterEach` verwijdert het als de test halfweg stopt. */
  let throwaway: ThrowawayAccount | undefined;
  let avatar = '';
  let banner = '';
  /** Elk pad dat deze test zag verschijnen, om op te ruimen. */
  const seen = new Set<string>();

  before(() => {
    cy.task('forgetSessions');
    // Eerst alles lezen, dan pas wijzigen. Mislukt het lezen, dan blijft dat deel achteraf zoals het was.
    cy.task<boolean>('isTest2InTestgroep').then((isMember) => {
      wasMember = isMember;
    });
    cy.task<string>('readAvatarPath', 'test1').then((test1) =>
      cy.task<string>('readAvatarPath', 'test2').then((test2) => {
        originalAvatars = { test1, test2 };
      }),
    );
    cy.task<TestContext>('getTestContext').then((result) => (context = result));
    cy.task('deleteE2eGroups');
    cy.task('leaveTestgroep');
    cy.task('writeAvatarPath', { user: 'test1', path: '' });
    cy.task<E2eGroup>('createE2eGroup').then((created) => {
      group = created;
      cy.task<boolean>('isBannerMigrationApplied', created.id).then((isApplied) => {
        has008 = isApplied;
      });
    });
  });

  // Eén taak die elke stap probeert: in Cypress stopt een `after` bij de eerste fout (review N65).
  after(() => {
    cy.then(() => {
      const start: PhotoTestStart = { avatars: originalAvatars, wasMember, seenPaths: [...seen] };
      cy.task('restorePhotoTest', start);
    });
  });

  afterEach(() => {
    if (throwaway !== undefined) cy.task('deleteThrowawayAccount', throwaway, { log: false });
    throwaway = undefined;
  });

  const loginAs = (user: 'TEST1' | 'TEST2') => cy.login(envValue(`${user}_EMAIL`), envValue(`${user}_PASSWORD`));
  const access = (user: 'test1' | 'test2' | 'anon', path: string) => cy.task('getPhotoAccess', { user, path });
  const tryBanner = (user: 'test1' | 'test2' | 'anon', path: string) => cy.task('tryBannerPath', { user, groupId: group.id, path });
  const ownPath = () => new RegExp(`^${context.test1Id}/[0-9a-f-]{36}\\.jpg$`);

  function openGroup() {
    get('tab-groepen').click();
    get(`group-card-${group.id}`).scrollIntoView().click();
    get('group-members-button').should('exist');
  }

  /** Slaat een test over die 008 nodig heeft. De reden staat in de titel, het logboek en de terminal. */
  function requires008(test: Mocha.Context) {
    if (has008) return;
    Cypress.log({ name: 'overgeslagen', message: '008_group_banner.sql is nog niet uitgevoerd in Supabase' });
    test.skip();
  }

  it('Story_016 AC1, AC2: test1 voegt een profielfoto toe en vervangt ze, en het oude bestand is weg', () => {
    loginAs('TEST1');
    get('tab-profiel').click();
    get('profile-photo-edit').click();
    pickPhotoWith('profile-photo-gallery');
    get('profile-toast').should('exist');
    expectPhotoLoaded('profile-photo-image');
    cy.task<string>('readAvatarPath', 'test1').then((first) => {
      seen.add(first);
      expect(first).to.match(ownPath());
      get('profile-photo-edit').click();
      pickPhotoWith('profile-photo-gallery', 800);
      get('profile-photo-gallery').should('not.exist');
      cy.task<string>('readAvatarPath', 'test1').then((second) => {
        seen.add(second);
        avatar = second;
        expect(second).to.match(ownPath()).and.not.equal(first);
        access('test1', first).should('deep.equal', NO_ACCESS);
        access('test1', second).should('deep.equal', FULL_ACCESS);
      });
    });
    cy.reload();
    cy.waitForHydration();
    expectPhotoLoaded('profile-photo-image');
  });

  it('Story_016 AC8: een buitenstaander krijgt de profielfoto niet, ook niet via zijn eigen profiel, en kan ze niet wijzigen', () => {
    access('test2', avatar).should('deep.equal', NO_ACCESS);
    access('anon', avatar).should('deep.equal', NO_ACCESS);
    cy.task('writeAvatarPath', { user: 'test2', path: avatar });
    access('test2', avatar).should('deep.equal', NO_ACCESS);
    cy.then(() => cy.task('writeAvatarPath', { user: 'test2', path: originalAvatars?.test2 ?? '' }));
    cy.task('clearAvatarOfTest1AsTest2').should('eq', 0);
    cy.task('removeAsTest2', avatar).should('eq', 0);
    cy.task('readAvatarPath', 'test1').should('eq', avatar);
  });

  it('Story_017 AC1: de maker voegt een banner toe, en ziet hem op het detail en in de lijst', () => {
    loginAs('TEST1');
    openGroup();
    get('group-banner-edit').click();
    pickPhotoWith('group-banner-gallery');
    get('group-toast').should('exist');
    expectPhotoLoaded('group-banner-image');
    get('group-back').click();
    expectPhotoLoaded(`group-banner-thumb-${group.id}`);
    cy.task<string>('readBannerPath', group.id).then((path) => {
      seen.add(path);
      banner = path;
      expect(path).to.match(ownPath());
      access('test1', path).should('deep.equal', FULL_ACCESS);
      access('test2', path).should('deep.equal', NO_ACCESS);
      access('anon', path).should('deep.equal', NO_ACCESS);
    });
  });

  it('Story_017 AC2, AC3: een lid ziet de profielfoto van de maker, maar kan de banner niet wijzigen', () => {
    cy.then(() => cy.task('joinE2eGroup', group.code));
    access('test2', avatar).should('deep.equal', FULL_ACCESS);
    loginAs('TEST2');
    openGroup();
    get('group-members-button').click();
    expectPhotoLoaded(`member-${context.test1Id}-avatar-image`);
    get('group-members-close').click();
    get('group-banner-edit').should('not.exist');
    ['', `${context.test2Id}/11111111-1111-4111-8111-111111111111.jpg`].forEach((path) => tryBanner('test2', path).should('eq', '0 gewijzigd'));
    cy.task('removeAsTest2', banner).should('eq', 0);
    cy.task('readBannerPath', group.id).should('eq', banner);
  });

  it('Story_017 AC1, AC4 (008): een lid ziet de banner, en na het verlaten van de groep niet meer', function () {
    requires008(this);
    access('test2', banner).should('deep.equal', FULL_ACCESS);
    access('anon', banner).should('deep.equal', NO_ACCESS);
    loginAs('TEST2');
    openGroup();
    expectPhotoLoaded('group-banner-image');
    cy.task('leaveE2eGroup', group.id);
    access('test2', banner).should('deep.equal', NO_ACCESS);
    tryBanner('test2', '').should('eq', '0 gewijzigd');
  });

  it('Story_017 AC5 (008): de maker kan geen vreemd of fout pad instellen', function () {
    requires008(this);
    [
      `${context.test2Id}/11111111-1111-4111-8111-111111111111.jpg`,
      `${context.test1Id}/foto.jpg`,
      `https://voorbeeld.be/${banner}`,
    ].forEach((path) => tryBanner('test1', path).should('eq', '23514'));
    cy.task('readBannerPath', group.id).should('eq', banner);
  });

  it('Story_017 AC6, BR-67 (008): verwijdert de maker zijn account, dan is de banner leeg en is een ander lid de maker', function () {
    requires008(this);
    const stamp = Date.now();
    const account: ThrowawayAccount = {
      email: `e2e-wegwerp-${stamp}@test.be`,
      password: `Wegwerp-${stamp}-${Cypress._.random(1e9)}`,
      username: `e2e-${stamp}`,
    };
    throwaway = account;
    cy.task('requireOpenSignup');
    cy.task<HandedOverGroup>('handOverBannerGroup', account, { log: false }).then(({ bannerBefore, bannerAfter, isTest1Creator }) => {
      expect(bannerBefore, 'banner vooraf').to.match(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/);
      expect(bannerAfter, 'banner na de overdracht').to.equal('');
      expect(isTest1Creator, 'test1 is de nieuwe maker').to.equal(true);
    });
  });

  it('Story_016 AC8: na het verlaten van de groep ziet test2 de profielfoto niet meer', () => {
    cy.task('leaveE2eGroup', group.id);
    access('test2', avatar).should('deep.equal', NO_ACCESS);
  });

  it('Story_016 AC3, Story_017 AC8: verwijderen maakt het pad leeg en wist het bestand', () => {
    loginAs('TEST1');
    openGroup();
    get('group-banner-edit').click();
    get('group-banner-remove').click();
    get('group-toast').should('exist');
    get('group-banner-icon').should('exist');
    cy.task('readBannerPath', group.id).should('eq', '');
    access('test1', banner).should('deep.equal', NO_ACCESS);
    get('tab-profiel').click();
    get('profile-photo-edit').click();
    get('profile-photo-remove').click();
    get('profile-photo-letter').should('exist');
    get('profile-toast').should('exist');
    cy.task('readAvatarPath', 'test1').should('eq', '');
    access('test1', avatar).should('deep.equal', NO_ACCESS);
  });
});

import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite } from '../support/display';
import { pickPhotoWith } from '../support/photo';
import {
  ALFA,
  BETA,
  expectGoodButtons,
  expectPhotoLoaded,
  FRIEND_ID,
  get,
  MY_ID,
  NEW_PATH,
  openApp,
  stubPhotoBackend,
  type PhotoBackend,
} from '../support/storedPhotos';

const OLD = `${MY_ID}/11111111-1111-4111-8111-111111111111.jpg`;
const OF_FRIEND = `${FRIEND_ID}/22222222-2222-4222-8222-222222222222.jpg`;
const THUMB = `group-banner-thumb-${ALFA.id}`;
const TEXTS = { nl, fr, en };

let backend: PhotoBackend;

function openGroups(start: Partial<PhotoBackend> = {}, options: Parameters<typeof openApp>[0] = {}) {
  backend = stubPhotoBackend(start);
  openApp(options);
  get('tab-groepen').click();
  get('group-list').should('be.visible');
}

function openGroup(start: Partial<PhotoBackend> = {}, options: Parameters<typeof openApp>[0] = {}) {
  openGroups(start, options);
  get(`group-card-${ALFA.id}`).click();
  get('group-members-button').should('exist');
}

const openCard = () => get('group-banner-edit').click();
const pick = () => pickPhotoWith('group-banner-gallery');

describe('Groepsbanner (Story_017)', () => {
  it('AC1: de maker voegt een banner toe, en hij staat op het detail, in de lijst en er nog na herladen', () => {
    openGroup();
    get('group-banner-icon').should('be.visible');
    get('group-banner-edit').should('have.attr', 'aria-label', nl.group.bannerAdd);
    openCard();
    cy.focused().should('have.text', nl.group.bannerTitle).and('have.attr', 'role', 'heading');
    get('group-banner-remove').should('not.exist');
    pick();
    get('group-toast').should('have.text', nl.group.bannerSaved).then(() => {
      expect(backend.banner).to.match(NEW_PATH);
      expect(backend.log).to.deep.equal([`upload ${backend.banner}`, `bewaar ${backend.banner}`]);
    });
    cy.get('@saveBanner').its('request.url').should('contain', `id=eq.${ALFA.id}`);
    expectPhotoLoaded('group-banner-image');
    get('group-banner-image').should('have.attr', 'role', 'img').and('have.attr', 'aria-label', 'Banner van Alfa');
    get('group-banner-edit').should('have.attr', 'aria-label', nl.group.bannerChange);
    cy.reload();
    cy.waitForHydration();
    expectPhotoLoaded('group-banner-image');
    get('group-back').click();
    expectPhotoLoaded(THUMB);
    get(THUMB).should('have.attr', 'aria-hidden', 'true');
    get(`group-banner-thumb-${BETA.id}`).should('not.exist');
  });

  it('AC8: vervangen wist het oude bestand pas na het bewaren, en verwijderen maakt eerst het pad leeg', () => {
    openGroup({ banner: OLD });
    expectPhotoLoaded('group-banner-image');
    openCard();
    pick();
    get('group-toast').should('have.text', nl.group.bannerSaved);
    get('group-banner-image').find('img').invoke('attr', 'src').should((src) => expect(src).to.contain(backend.banner));
    cy.then(() => {
      const replaced = backend.banner;
      expect(backend.log).to.deep.equal([`upload ${replaced}`, `bewaar ${replaced}`, `wis ${OLD}`]);
      openCard();
      get('group-banner-remove').should('have.text', nl.group.bannerRemove).click();
      get('group-toast').should('have.text', nl.group.bannerRemoved);
      get('group-banner-icon').should('exist').then(() => expect(backend.log.slice(3)).to.deep.equal(['bewaar ', `wis ${replaced}`]));
    });
    get('group-back').click();
    get(`group-card-${ALFA.id}`).should('be.visible');
    get(THUMB).should('not.exist');
  });

  it('AC2: een gewoon lid ziet de banner, maar geen knop', () => {
    openGroup({ banner: OF_FRIEND, creator: FRIEND_ID });
    expectPhotoLoaded('group-banner-image');
    get('group-banner-edit').should('not.exist');
    cy.contains(nl.group.bannerChange).should('not.exist');
    get('group-back').click();
    expectPhotoLoaded(THUMB);
  });

  it('AC3: weigert de database zonder fout (geen gewijzigde rij), dan zegt de app dat het niet gelukt is', () => {
    openGroup({ banner: OLD });
    cy.intercept('PATCH', '**/rest/v1/groups*', { statusCode: 406, body: { code: 'PGRST116', message: '0 rows' } });
    openCard();
    pick();
    get('group-banner-error').should('have.text', nl.errors.bannerDenied);
    get('group-banner-remove').click();
    get('group-banner-error').should('have.text', nl.errors.bannerDenied);
    get('group-toast').should('not.exist');
    cy.then(() => {
      const uploaded = backend.log[0].replace('upload ', '');
      expect(backend.log).to.deep.equal([`upload ${uploaded}`, `wis ${uploaded}`]);
      expect(backend.banner).to.equal(OLD);
    });
    expectPhotoLoaded('group-banner-image');
  });

  it('AC8: mislukt de upload of het bewaren, dan blijft de oude banner, met een melding', () => {
    openGroup({ banner: OLD });
    cy.intercept({ method: 'POST', url: '**/storage/v1/object/photos/**', times: 1 }, { statusCode: 500, body: { message: 'fout' } });
    openCard();
    pick();
    get('group-banner-error').should('have.text', nl.errors.bannerSave).then(() => expect(backend.log).to.deep.equal([]));
    cy.intercept('PATCH', '**/rest/v1/groups*', { statusCode: 500, body: { message: 'fout' } });
    pick();
    cy.wait('@upload');
    // Een serverfout zegt niet of de wijziging nog doorgaat. Daarom wist de app niets (N67).
    get('group-banner-error').should('have.text', nl.errors.bannerSave).then(() => {
      expect(backend.log).to.have.length(1);
      expect(backend.log[0]).to.match(/^upload /);
    });
    get('group-banner-remove').click();
    get('group-banner-error').should('have.text', nl.errors.bannerRemove);
    expectPhotoLoaded('group-banner-image');
  });

  it('AC8: annuleren verandert niets, en tijdens het bewaren zijn alle knoppen uit', () => {
    openGroup({ banner: OLD });
    openCard();
    get('group-banner-gallery').click();
    get('file-input').trigger('cancel', { force: true });
    get('group-banner-error').should('not.exist');
    get('group-banner-cancel').click();
    // De kaart is dicht en het scherm staat nog gescrold, dus eerst terug naar de knop.
    get('group-banner-edit').scrollIntoView().should('be.visible').then(() => expect(backend.log).to.deep.equal([]));

    cy.intercept('POST', '**/storage/v1/object/photos/**', { delay: 2000, body: { Id: 'x', Key: 'photos/x' } }).as('slowUpload');
    openCard();
    pick();
    get('group-banner-busy').should('have.text', nl.photo.saving);
    ['group-banner-gallery', 'group-banner-remove', 'group-banner-cancel'].forEach((id) =>
      get(id).should('have.attr', 'aria-disabled', 'true').click({ force: true }),
    );
    get('group-toast').should('have.text', nl.group.bannerSaved);
    cy.get('@slowUpload.all').should('have.length', 1);
  });

  it('teruggaan tijdens het bewaren mag: de banner staat er bij het volgende laden', () => {
    openGroup();
    cy.intercept('POST', '**/storage/v1/object/photos/**', { delay: 2000, body: { Id: 'x', Key: 'photos/x' } });
    openCard();
    pick();
    get('group-banner-busy').should('exist');
    get('group-back').click();
    cy.wait('@saveBanner');
    get('tab-index').click();
    get('tab-groepen').click();
    expectPhotoLoaded(THUMB);
  });

  /** Het antwoord dat de database gaf vóór de wijziging, maar dat pas veel later aankomt. */
  const oldGroup = () => ({ ...ALFA, photo_url: OLD, invite_code: 'ABC234', created_by: MY_ID, created_at: '2026-01-01T12:00:00Z', group_members: [{ count: 2 }] });
  const expectNewBanner = (testId: string) =>
    get(testId).find('img').invoke('attr', 'src').should((src) => expect(src).to.contain(backend.banner).and.not.contain(OLD));

  it('N66: een late lading van het groepsdetail zet de oude banner niet terug', () => {
    openGroup({ banner: OLD });
    cy.intercept({ method: 'GET', url: '**/rest/v1/groups*', query: { id: `eq.${ALFA.id}` }, times: 1 }, { delay: 3000, body: oldGroup() }).as('lateRead');
    get('tab-index').click();
    get('home-week').should('be.visible');
    get('tab-groepen').click();
    openCard();
    pick();
    get('group-toast').should('have.text', nl.group.bannerSaved);
    cy.wait('@lateRead');
    cy.wait(500);
    expectNewBanner('group-banner-image');
  });

  it('N66: een late lading van de lijst zet de oude banner niet terug', () => {
    openGroups({ banner: OLD });
    expectPhotoLoaded(THUMB);
    cy.intercept({ method: 'GET', url: '**/rest/v1/groups*', times: 1 }, { delay: 5000, body: [oldGroup()] }).as('lateList');
    get('tab-index').click();
    get('home-week').should('be.visible');
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    openCard();
    pick();
    get('group-toast').should('have.text', nl.group.bannerSaved);
    get('group-back').click();
    expectNewBanner(THUMB);
    cy.wait('@lateList');
    cy.wait(500);
    expectNewBanner(THUMB);
  });

  it('AC7: een banner die niet laadt wordt het icoon, en blijft te verwijderen', () => {
    openGroups({ banner: OLD, broken: [OLD] });
    cy.wait('@broken');
    get(THUMB).should('not.exist');
    get(`group-card-${ALFA.id}`).click();
    get('group-banner-icon').should('be.visible');
    get('group-banner-edit').should('have.attr', 'aria-label', nl.group.bannerChange).click();
    get('group-banner-remove').should('be.visible');
  });

  it('elk scherm vraagt zijn links in één keer', () => {
    backend = stubPhotoBackend({ banner: OLD, avatar: OLD, friendAvatar: OF_FRIEND });
    openApp();
    cy.then(() => (backend.signed = []));
    get('tab-groepen').click();
    expectPhotoLoaded(THUMB);
    cy.then(() => expect(backend.signed).to.deep.equal([[OLD]]));
    get(`group-card-${ALFA.id}`).click();
    expectPhotoLoaded('group-banner-image');
    cy.then(() => expect(backend.signed).to.deep.equal([[OLD], [OLD, OF_FRIEND]]));
    // Toevoegen toont geen banners en vraagt dus geen links.
    get('tab-toevoegen').click();
    get(`group-chip-${ALFA.id}`).should('exist').then(() => expect(backend.signed).to.have.length(2));
  });

  (['nl', 'fr', 'en'] as const).forEach((language) => {
    it(`AC8, AC9: alle teksten en meldingen in ${language}`, () => {
      const t = TEXTS[language];
      openGroup({ banner: OLD }, { language });
      get('group-banner-image').should('have.attr', 'aria-label', t.group.bannerLabel.replace('{{group}}', 'Alfa'));
      get('group-banner-edit').should('have.attr', 'aria-label', t.group.bannerChange);
      openCard();
      [t.group.bannerTitle, t.group.bannerHint, t.photo.pick, t.group.bannerRemove].forEach((text) => cy.contains(text).should('exist'));
      expectGoodButtons(['group-banner-gallery', 'group-banner-remove', 'group-banner-cancel']);
      cy.intercept({ method: 'POST', url: '**/storage/v1/object/photos/**', times: 1 }, { statusCode: 500, body: { message: 'Internal error' } });
      pick();
      get('group-banner-error').should('have.text', t.errors.bannerSave);
      get('group-banner-remove').click();
      get('group-toast').should('have.text', t.group.bannerRemoved);
      get('group-banner-edit').should('have.attr', 'aria-label', t.group.bannerAdd);
      get('tab-profiel').click();
      get('privacy-row').click();
      get('privacy-screen').should('contain.text', t.privacy.data.banner).and('contain.text', t.privacy.who.banner).and('contain.text', t.privacy.location.text);
    });
  });

  (['normal', 'black-on-white', 'white-on-black'] as const).forEach((displayMode) => {
    it(`AC8: in ${displayMode} blijft de foto in kleur en is de terugknop een vol vlak`, () => {
      const isNormal = displayMode === 'normal';
      const surface = { normal: 'rgb(26, 26, 26)', 'black-on-white': 'rgb(255, 255, 255)', 'white-on-black': 'rgb(0, 0, 0)' }[displayMode];
      openGroups({ banner: OLD, avatar: OLD, friendAvatar: OF_FRIEND }, { displayMode });
      expectPhotoLoaded(THUMB);
      if (!isNormal) {
        get(THUMB).parent().should('have.css', 'border-top-width', '2px');
        expectOnlyBlackAndWhite();
      }
      get(`group-card-${ALFA.id}`).click();
      expectPhotoLoaded('group-banner-image');
      get('group-back').should('have.css', 'background-color', surface).then(($back) => {
        const { left, top, width, height } = $back[0].getBoundingClientRect();
        const onTop = $back[0].ownerDocument.elementFromPoint(left + width / 2, top + height / 2);
        expect(onTop !== null && $back[0].contains(onTop), 'de terugknop ligt boven de foto').to.equal(true);
      });
      openCard();
      if (!isNormal) {
        get('group-banner-image').parent().should('have.css', 'border-top-width', '2px');
        expectOnlyBlackAndWhite();
      }
      get('group-banner-cancel').click();
      get('group-back').click();
      get('group-list').should('be.visible');
    });
  });
});

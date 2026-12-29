import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite } from '../support/display';
import { GPS_MARKER, pickPhotoWith } from '../support/photo';
import {
  ALFA,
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
const FRIEND = `${FRIEND_ID}/22222222-2222-4222-8222-222222222222.jpg`;
const TEXTS = { nl, fr, en };

let backend: PhotoBackend;

function openProfile(start: Partial<PhotoBackend> = {}, options: Parameters<typeof openApp>[0] = {}) {
  backend = stubPhotoBackend(start);
  openApp(options);
  get('tab-profiel').click();
  get('profile-photo-edit').should('be.visible');
}

const openCard = () => get('profile-photo-edit').click();
const pick = () => pickPhotoWith('profile-photo-gallery');
const expectLetter = (testId: string, letter: string) => get(`${testId}-letter`).first().should('have.text', letter);

describe('Profielfoto (Story_016)', () => {
  it('AC1: toevoegen bewaart alleen het pad, en de foto staat er meteen, op Home, in de feed, in de groep en na herladen', () => {
    openProfile();
    expectLetter('profile-photo', 'T');
    get('profile-photo-letter').should('have.attr', 'aria-label', nl.profile.photoNone).and('have.attr', 'role', 'img');
    get('profile-photo-edit').should('have.text', nl.profile.photoAdd);
    openCard();
    get('profile-photo-remove').should('not.exist');
    get('profile-photo-camera').should('not.exist');
    pick();
    get('profile-toast').should('have.text', nl.profile.photoSaved);
    expectPhotoLoaded('profile-photo-image');
    get('profile-photo-image').should('have.attr', 'aria-label', nl.profile.photoLabel).and('have.css', 'border-radius', '999px');
    get('profile-photo-gallery').should('not.exist');
    get('profile-photo-edit').should('have.text', nl.profile.photoChange);

    cy.wait('@upload').then(({ request }) => {
      expect(request.headers['content-type']).to.equal('image/jpeg');
      expect(Cypress.Buffer.from(request.body).includes(GPS_MARKER), 'gps-gegevens').to.equal(false);
      expect(backend.avatar).to.match(NEW_PATH);
      expect(backend.log).to.deep.equal([`upload ${backend.avatar}`, `bewaar ${backend.avatar}`]);
    });

    get('tab-index').click();
    get('home-avatar').find('img').should('exist');
    cy.contains('[data-testid="feed-card"]', nl.common.you).find('[data-testid="feed-card-avatar-image"]').should('exist');
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('group-members-button').click();
    expectPhotoLoaded(`member-${MY_ID}-avatar-image`);
    get('group-members-close').click();
    get('tab-profiel').click();
    cy.reload();
    cy.waitForHydration();
    expectPhotoLoaded('profile-photo-image');
  });

  it('N64: Profiel openen geeft geen fout in de console', () => {
    backend = stubPhotoBackend({ avatar: OLD });
    openApp();
    cy.window().then((win) => cy.spy(win.console, 'error').as('consoleError'));
    get('tab-profiel').click();
    expectPhotoLoaded('profile-photo-image');
    cy.get('@consoleError').should('not.have.been.calledWithMatch', 'An effect function must not return anything');
  });

  it('AC2: vervangen wist het oude bestand pas na het bewaren', () => {
    openProfile({ avatar: OLD });
    expectPhotoLoaded('profile-photo-image');
    openCard();
    pick();
    get('profile-toast').should('have.text', nl.profile.photoSaved).then(() => {
      expect(backend.avatar).to.match(NEW_PATH).and.not.equal(OLD);
      expect(backend.log).to.deep.equal([`upload ${backend.avatar}`, `bewaar ${backend.avatar}`, `wis ${OLD}`]);
    });
    get('profile-photo-image').find('img').invoke('attr', 'src').should((src) => expect(src).to.contain(backend.avatar));
  });

  it('AC3: verwijderen maakt eerst het pad leeg, en overal staat weer de letter', () => {
    openProfile({ avatar: OLD });
    openCard();
    get('profile-photo-remove').click();
    get('profile-toast').should('have.text', nl.profile.photoRemoved).then(() => expect(backend.log).to.deep.equal(['bewaar ', `wis ${OLD}`]));
    expectLetter('profile-photo', 'T');
    get('profile-photo-edit').should('have.text', nl.profile.photoAdd);
    get('tab-index').click();
    get('home-avatar').should('have.text', 'T').find('img').should('not.exist');
    cy.contains('[data-testid="feed-card"]', nl.common.you).find('[data-testid="feed-card-avatar-letter"]').should('have.text', 'T');
  });

  it('AC4: mislukt de upload, dan blijft de oude foto en wordt er niets bewaard of gewist', () => {
    openProfile({ avatar: OLD });
    cy.intercept('POST', '**/storage/v1/object/photos/**', { statusCode: 500, body: { message: 'fout' } });
    openCard();
    pick();
    get('profile-photo-error').should('have.text', nl.errors.profilePhotoSave).and('have.attr', 'aria-live', 'polite');
    get('profile-photo-gallery').should('not.have.attr', 'aria-disabled');
    get('profile-toast').should('not.exist');
    expectPhotoLoaded('profile-photo-image');
    cy.then(() => expect(backend.log).to.deep.equal([]));
  });

  [
    { reason: 'een serverfout blijft de oude foto, en blijft het nieuwe bestand staan (N67)', statusCode: 500, body: { message: 'fout' }, isRefused: false },
    { reason: 'geen gewijzigde rij blijft de oude foto, en verdwijnt alleen de nieuwe upload', statusCode: 406, body: { code: 'PGRST116', message: '0 rows' }, isRefused: true },
  ].forEach(({ reason, statusCode, body, isRefused }) => {
    it(`AC4: bij ${reason}`, () => {
      openProfile({ avatar: OLD });
      cy.intercept('PATCH', '**/rest/v1/profiles*', { statusCode, body });
      openCard();
      pick();
      get('profile-photo-error').should('have.text', nl.errors.profilePhotoSave).then(() => {
        const uploaded = backend.log[0].replace('upload ', '');
        expect(uploaded).to.match(NEW_PATH);
        expect(backend.log).to.deep.equal([`upload ${uploaded}`, ...(isRefused ? [`wis ${uploaded}`] : [])]);
        expect(backend.avatar).to.equal(OLD);
      });
      expectPhotoLoaded('profile-photo-image');
      // Opnieuw openen wist de melding.
      get('profile-photo-cancel').click();
      openCard();
      get('profile-photo-error').should('not.exist');
    });
  });

  it('AC4: mislukt het verwijderen, dan blijft de foto met een melding', () => {
    openProfile({ avatar: OLD });
    cy.intercept('PATCH', '**/rest/v1/profiles*', { statusCode: 500, body: { message: 'fout' } });
    openCard();
    get('profile-photo-remove').click();
    get('profile-photo-error').should('have.text', nl.errors.profilePhotoRemove);
    get('profile-photo-image').should('exist');
    cy.then(() => expect(backend.log).to.deep.equal([]));
  });

  it('AC5: annuleren in de galerij of in de kaart verandert niets, en een onleesbaar bestand geeft een melding', () => {
    openProfile({ avatar: OLD });
    openCard();
    get('profile-photo-gallery').click();
    get('profile-photo-busy').should('not.exist');
    get('profile-photo-cancel').should('not.have.attr', 'aria-disabled');
    get('file-input').trigger('cancel', { force: true });
    get('file-input').should('not.exist');
    get('profile-photo-error').should('not.exist');
    get('profile-photo-gallery').should('be.visible').click();
    get('file-input').selectFile({ contents: Cypress.Buffer.from('geen foto'), fileName: 'stuk.jpg', mimeType: 'image/jpeg' }, { force: true });
    get('profile-photo-error').should('have.text', nl.errors.photoOpen);
    get('profile-photo-cancel').click();
    get('profile-photo-edit').should('be.visible');
    cy.then(() => expect(backend.log).to.deep.equal([]));
  });

  it('AC5: een foto die nog uit een open galerij komt na "Annuleren", wordt niet bewaard', () => {
    openProfile();
    openCard();
    get('profile-photo-gallery').click();
    get('profile-photo-cancel').click();
    get('file-input').selectFile({ contents: Cypress.Buffer.from('x'), fileName: 'a.jpg', mimeType: 'image/jpeg' }, { force: true });
    get('profile-photo-edit').should('be.visible');
    cy.wait(500).then(() => expect(backend.log).to.deep.equal([]));
    get('profile-toast').should('not.exist');
  });

  it('AC6: tijdens het bewaren zijn de knoppen, uitloggen en account verwijderen uit, en vertrekt er één foto', () => {
    openProfile({ avatar: OLD });
    cy.intercept('POST', '**/storage/v1/object/photos/**', { delay: 2500, body: { Id: 'x', Key: 'photos/x' } }).as('slowUpload');
    openCard();
    pick();
    get('profile-photo-busy').should('have.text', nl.photo.saving).and('have.attr', 'aria-live', 'polite');
    ['profile-photo-gallery', 'profile-photo-remove', 'profile-photo-cancel', 'logout-button', 'delete-account-button'].forEach((id) => {
      get(id).should('have.attr', 'aria-disabled', 'true').click({ force: true });
    });
    get('profile-photo-gallery').find('[role="progressbar"]').should('exist');
    get('settings-button').should('not.have.attr', 'aria-disabled');
    get('profile-photo-image').should('exist');
    get('profile-toast').should('have.text', nl.profile.photoSaved);
    cy.get('@slowUpload.all').should('have.length', 1);
    ['logout-button', 'delete-account-button'].forEach((id) => get(id).should('not.have.attr', 'aria-disabled'));
  });

  it('design K16: er is hoogstens één kaart open', () => {
    openProfile();
    openCard();
    cy.focused().should('have.text', nl.profile.photoTitle).and('have.attr', 'role', 'heading');
    get('username-edit').should('not.exist');
    get('profile-photo-cancel').click();
    get('username-edit').click();
    get('profile-photo-edit').should('not.exist');
    get('username-cancel').click();
    get('profile-photo-edit').should('be.visible');
  });

  it('BR-61: een foto die niet laadt wordt de letter, en blijft te verwijderen', () => {
    openProfile({ avatar: OLD, friendAvatar: FRIEND, broken: [OLD, FRIEND] });
    cy.wait('@broken');
    expectLetter('profile-photo', 'T');
    get('profile-photo-letter').should('have.attr', 'aria-label', nl.profile.photoLabel);
    get('profile-photo-edit').should('have.text', nl.profile.photoChange);
    openCard();
    get('profile-photo-remove').should('be.visible');
    get('tab-index').click();
    cy.contains('[data-testid="feed-card"]', 'Vriend').find('[data-testid="feed-card-avatar-letter"]').should('have.text', 'V');
  });

  it('AC1: de foto van een vriend staat bij "Nu actief", in de feed en bij de leden, met één aanvraag voor links per scherm', () => {
    backend = stubPhotoBackend({ avatar: OLD, friendAvatar: FRIEND });
    openApp();
    get(`active-friend-${FRIEND_ID}`).find('img').should('exist');
    cy.contains('[data-testid="feed-card"]', 'Vriend').find('[data-testid="feed-card-avatar-image"]').should('have.attr', 'aria-hidden', 'true');
    cy.then(() => {
      expect(backend.signed).to.have.length(1);
      expect([...backend.signed[0]].sort()).to.deep.equal([OLD, FRIEND].sort());
    });
    get('tab-groepen').click();
    get(`group-card-${ALFA.id}`).click();
    get('group-members-button').click();
    expectPhotoLoaded(`member-${FRIEND_ID}-avatar-image`);
    cy.then(() => expect(backend.signed).to.have.length(2));
  });

  it('een late lading van Home zet de oude foto niet terug', () => {
    openProfile({ avatar: OLD });
    // Home leest de oude foto en antwoordt pas als de nieuwe al bewaard is.
    let isReadByHome = false;
    cy.intercept('GET', '**/rest/v1/profiles*', (req) => {
      isReadByHome = true;
      req.reply({ delay: 3000, body: { avatar_url: OLD } });
    }).as('lateRead');
    get('tab-index').click();
    // Home vraagt de foto pas na de groepen. Wie sneller weggaat, test niets.
    get('home-week').should(() => expect(isReadByHome, 'Home vraagt de foto').to.equal(true));
    get('tab-profiel').click();
    cy.intercept('GET', '**/rest/v1/profiles*', (req) => req.reply({ avatar_url: backend.avatar }));
    openCard();
    pick();
    get('profile-toast').should('exist');
    cy.wait('@lateRead');
    cy.wait(500);
    get('profile-photo-image').find('img').invoke('attr', 'src').should((src) => expect(src).to.contain(backend.avatar).and.not.contain(OLD));
  });

  (['nl', 'fr', 'en'] as const).forEach((language) => {
    it(`AC7: alle teksten en meldingen in ${language}`, () => {
      const t = TEXTS[language];
      openProfile({ avatar: OLD }, { language });
      get('profile-photo-edit').should('have.text', t.profile.photoChange);
      openCard();
      [t.profile.photoTitle, t.profile.photoHint, t.photo.pick, t.photo.remove, t.common.cancel].forEach((text) => cy.contains(text).should('exist'));
      expectGoodButtons(['profile-photo-gallery', 'profile-photo-remove', 'profile-photo-cancel']);
      cy.intercept('POST', '**/storage/v1/object/photos/**', { statusCode: 500, body: { message: 'Internal error' } });
      pick();
      get('profile-photo-error').should('have.text', t.errors.profilePhotoSave);
      get('profile-photo-remove').click();
      get('profile-toast').should('have.text', t.profile.photoRemoved);
      get('delete-account-button').click();
      get('delete-account-screen').should('contain.text', t.delete.goesAccount).and('contain.text', t.delete.staysGroups);
      get('delete-cancel').click();
      get('privacy-row').click();
      get('privacy-screen').should('contain.text', t.privacy.data.profilePhoto).and('contain.text', t.privacy.who.profilePhoto).and('contain.text', t.privacy.who.banner);
    });
  });

  (['black-on-white', 'white-on-black'] as const).forEach((displayMode) => {
    it(`AC7: alleen zwart en wit in ${displayMode}, met de foto in kleur`, () => {
      openProfile({ friendAvatar: FRIEND }, { displayMode });
      get('profile-photo-letter').should('have.css', 'border-top-width', '4px');
      expectOnlyBlackAndWhite();
      openCard();
      expectOnlyBlackAndWhite();
      cy.intercept('POST', '**/storage/v1/object/photos/**', { delay: 2500, statusCode: 500, body: { message: 'x' } });
      pick();
      get('profile-photo-busy').should('exist');
      get('logout-button').should('have.css', 'border-style', 'dashed');
      expectOnlyBlackAndWhite();
      get('profile-photo-error').should('exist');
      expectOnlyBlackAndWhite();
      cy.then(() => (backend.avatar = OLD));
      get('tab-index').click();
      get('home-avatar').find('img').should('exist');
      expectOnlyBlackAndWhite();
      get('tab-profiel').click();
      expectPhotoLoaded('profile-photo-image');
      get('profile-photo-image').should('have.css', 'border-top-width', '4px');
      expectOnlyBlackAndWhite();
    });
  });
});

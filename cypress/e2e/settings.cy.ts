import en from '../../src/i18n/en.json';
import fr from '../../src/i18n/fr.json';
import nl from '../../src/i18n/nl.json';
import { expectOnlyBlackAndWhite, expectTextFitsWidth } from '../support/display';
import { expectGoodButtons, get, MY_ID, openApp, stubPhotoBackend } from '../support/storedPhotos';

const TEXTS = { nl, fr, en };
const PHOTO = `${MY_ID}/11111111-1111-4111-8111-111111111111.jpg`;

const openSettings = () => {
  get('tab-profiel').click();
  get('settings-button').click();
  get('settings-screen').should('be.visible');
};
const expectNoCard = () => {
  get('username-edit').should('be.visible');
  get('profile-photo-edit').should('be.visible');
  get('profile-username-input').should('not.exist');
  get('profile-photo-gallery').should('not.exist');
};

describe('Instellingen wijzigen ook het profiel (Story_027, AC4)', () => {
  it('de naam: Profiel opent met het veld al open, en een later bezoek opent niets', () => {
    stubPhotoBackend();
    openApp();
    openSettings();
    get('settings-username').click();
    get('profile-username-input').should('be.visible').and('have.value', 'test');
    get('profile-photo-gallery').should('not.exist');

    get('tab-index').click();
    get('home-greeting').should('be.visible');
    get('tab-profiel').click();
    get('profile-screen').should('be.visible');
    cy.reload();
    expectNoCard();
  });

  it('de foto: Profiel opent met de fotokaart open, en de andere kaart gaat dicht', () => {
    stubPhotoBackend();
    openApp();
    openSettings();
    get('settings-photo').should('have.attr', 'aria-label', nl.profile.photoAdd).click();
    get('profile-photo-gallery').should('be.visible');
    get('profile-username-input').should('not.exist');

    get('settings-button').click();
    get('settings-username').click();
    get('profile-username-input').should('be.visible');
    get('profile-photo-gallery').should('not.exist');

    get('settings-button').click();
    get('settings-photo').click();
    get('profile-photo-gallery').should('be.visible');
    get('profile-username-input').should('not.exist');
  });

  it('na sluiten van de kaart blijft ze dicht, ook na een ander tabblad', () => {
    stubPhotoBackend();
    openApp();
    openSettings();
    get('settings-photo').click();
    get('profile-photo-gallery').should('be.visible');
    get('profile-photo-cancel').click();
    expectNoCard();
    get('tab-index').click();
    get('tab-profiel').click();
    expectNoCard();
  });

  it('met een foto staat er "Foto wijzigen"', () => {
    stubPhotoBackend({ avatar: PHOTO });
    openApp();
    openSettings();
    get('settings-photo').should('have.attr', 'aria-label', nl.profile.photoChange);
  });

  (['nl', 'fr', 'en'] as const).forEach((language) => {
    (['normal', 'black-on-white', 'white-on-black'] as const).forEach((displayMode) => {
      it(`DoD-9: de kaart past op 320 breed, in ${language} en ${displayMode}`, () => {
        cy.viewport(320, 640);
        stubPhotoBackend();
        openApp({ language, displayMode });
        cy.viewport(320, 640);
        openSettings();
        const texts = TEXTS[language];
        get('settings-screen').contains('[role="heading"]', texts.tabs.profile).should('be.visible');
        get('settings-username').should('have.attr', 'aria-label', texts.profile.changeUsername);
        get('settings-photo').should('have.attr', 'aria-label', texts.profile.photoAdd);
        expectGoodButtons(['settings-back', 'settings-username', 'settings-photo', 'settings-intro']);
        expectTextFitsWidth('settings-screen');
        if (displayMode !== 'normal') expectOnlyBlackAndWhite();
      });
    });
  });
});

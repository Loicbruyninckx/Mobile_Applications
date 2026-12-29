import nl from '../../src/i18n/nl.json';
import { ALFA, expectGoodButtons, get, openApp, stubPhotoBackend } from '../support/storedPhotos';

describe('Elk scherm heeft een kop voor de schermlezer (Story_027, AC5)', () => {
  const headings = (names: string[]) => names.forEach((name) => cy.contains('[role="heading"]:visible', name).should('exist'));

  it('de tabbladen en Instellingen', () => {
    stubPhotoBackend();
    openApp();
    get('home-greeting').should('have.attr', 'role', 'heading');
    get('tab-groepen').click();
    headings([nl.groups.title, nl.groups.gotCode]);
    get('tab-mijn-ratings').click();
    headings([nl.ratings.title]);
    get('tab-profiel').click();
    get('profile-username').should('have.attr', 'role', 'heading');
    get('settings-button').click();
    headings([nl.settings.title, nl.tabs.profile]);
    get('tab-toevoegen').click();
    headings([nl.add.header, nl.add.titleStart]);
  });
});

describe('Elke knop is groot genoeg en heeft een rol en een label (Story_027, AC5)', () => {
  /** Meet alles wat je op het scherm kan aanraken. Een invoerveld telt niet mee, want daar is het hele vak eromheen klikbaar. */
  const expectAllGood = (screen: string) => {
    cy.wait(300);
    cy.get('button:visible, a:visible, [tabindex="0"]:visible').not('input, textarea').should(($items) => {
      expect($items.length, `knoppen op ${screen}`).to.be.greaterThan(0);
      const wrong = $items.toArray().filter((item) => {
        const label = item.getAttribute('aria-label') ?? '';
        return item.getBoundingClientRect().height < 48 || label === '' || (item.getAttribute('role') ?? '') === '';
      });
      expect(wrong.map((item) => `${item.getAttribute('data-testid')} "${item.textContent}" ${item.getBoundingClientRect().height}`), screen).to.deep.equal([]);
    });
  };

  it('op login, registreren en privacy', () => {
    cy.viewport(360, 740);
    cy.visit('/login');
    get('login-button').should('be.visible');
    expectAllGood('login');
    get('switch-mode-button').click();
    expectAllGood('registreren');
    cy.visit('/privacy');
    get('privacy-screen').should('be.visible');
    expectAllGood('privacy');
  });

  it('op alle schermen na het inloggen', () => {
    stubPhotoBackend();
    openApp();
    get('home-week').should('be.visible');
    expectAllGood('home');
    get('tab-groepen').click();
    expectAllGood('groepen');
    get(`group-card-${ALFA.id}`).click();
    get('group-members-button').should('exist');
    expectAllGood('groep');
    get('group-invite-button').click();
    get('copy-code-button').should('exist');
    expectAllGood('groep, met de uitnodiging open');
    get('group-members-button').click();
    expectAllGood('groep, met de leden open');
    get('group-members-close').click();
    get('tab-toevoegen').click();
    expectAllGood('toevoegen');
    get('tab-mijn-ratings').click();
    expectAllGood('mijn ratings');
    get('tab-profiel').click();
    expectAllGood('profiel');
    get('settings-button').click();
    expectAllGood('instellingen');
    get('settings-intro').click();
    expectAllGood('uitleg');
  });
});

describe('Een groep heeft dezelfde lege staat en fout als de andere detailschermen (Story_027, AC5)', () => {
  const openGroupWith = (answer: object) => {
    stubPhotoBackend();
    cy.intercept('GET', '**/rest/v1/groups*id=eq.*', answer).as('group');
    openApp();
    cy.visit('/groepen/weg');
  };

  [
    { situation: 'een onbekende groep', answer: { body: [] } },
    { situation: 'een ongeldig id', answer: { statusCode: 400, body: { code: '22P02', message: 'invalid input syntax for type uuid' } } },
  ].forEach(({ situation, answer }) => {
    it(`${situation}: een kop, "Groep niet gevonden" en een knop naar Home`, () => {
      openGroupWith(answer);
      cy.contains('[role="heading"]', nl.group.header).should('be.visible');
      get('group-missing').should('contain.text', nl.group.notFound).and('contain.text', nl.errors.groupMissing);
      get('group-retry').should('not.exist');
      expectGoodButtons(['group-back', 'group-home']);
      get('group-home').click();
      get('home-greeting').should('be.visible');
    });
  });

  it('een fout: "Er ging iets mis", en "Opnieuw proberen" laadt de groep', () => {
    let isBroken = true;
    stubPhotoBackend();
    cy.intercept('GET', '**/rest/v1/groups*id=eq.*', (req) => {
      // Zonder antwoord hier neemt de gewone nagebootste backend het over.
      if (isBroken) req.reply({ statusCode: 500, body: { message: 'fout' } });
    });
    openApp();
    cy.visit(`/groepen/${ALFA.id}`);
    cy.contains(nl.common.somethingWrong).should('be.visible');
    cy.contains(nl.errors.groupLoad).should('be.visible');
    get('group-missing').should('not.exist');
    get('group-retry').then(() => {
      isBroken = false;
    });
    get('group-retry').click();
    cy.contains('[role="heading"]:visible', ALFA.name).should('exist');
  });
});

describe('Tekst op een smal scherm (Story_027, AC5)', () => {
  (['nl', 'fr', 'en'] as const).forEach((language) => {
    it(`de groepscode breekt niet af en de cijfers van je week raken elkaar niet, in ${language}`, () => {
      stubPhotoBackend();
      openApp({ language });
      cy.viewport(360, 740);
      // De letters zelf tellen, want hun vak is even breed als de kolom.
      const letters = ($number: JQuery<HTMLElement>) => {
        const range = $number[0].ownerDocument.createRange();
        range.selectNodeContents($number.next()[0]);
        return range.getBoundingClientRect();
      };
      get('home-week-styles').then(($styles) =>
        get('home-week-cafes').should(($cafes) => expect(letters($cafes).left - letters($styles).right).to.be.at.least(12)),
      );
      get('tab-groepen').click();
      get(`group-card-${ALFA.id}`).click();
      get('group-invite-button').click();
      get('group-code').should(($code) => {
        const lineHeight = parseFloat(getComputedStyle($code[0]).lineHeight);
        expect($code[0].getBoundingClientRect().height, 'één regel').to.be.lessThan(lineHeight * 1.5);
      });
      expectGoodButtons(['copy-code-button']);
    });
  });
});

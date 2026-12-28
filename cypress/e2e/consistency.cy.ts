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
      get('group-code').should(($code) => {
        const lineHeight = parseFloat(getComputedStyle($code[0]).lineHeight);
        expect($code[0].getBoundingClientRect().height, 'één regel').to.be.lessThan(lineHeight * 1.5);
      });
      expectGoodButtons(['copy-code-button']);
    });
  });
});

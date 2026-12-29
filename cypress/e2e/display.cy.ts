import { DISPLAY_KEY, expectOnlyBlackAndWhite, PAPER, pressKey, type HighContrastMode } from '../support/display';
import { FAKE_GROUPS, stubBackend } from '../support/fakeBackend';

const [ALFA] = FAKE_GROUPS;
const USER_ID = '00000000-0000-4000-8000-000000000001';
const HOUR = 60 * 60 * 1000;
const NORMAL_BACKGROUND = 'rgb(11, 11, 11)';
const NORMAL_ACCENT = 'rgb(218, 255, 62)';
const MODES: HighContrastMode[] = ['black-on-white', 'white-on-black'];

const get = (testId: string) => cy.get(`[data-testid="${testId}"]`);
const pageBackground = () => cy.get('body').should('be.visible').invoke('css', 'background-color');
const storedMode = () => cy.window().then((win) => win.localStorage.getItem(DISPLAY_KEY));

/** Opent de app, met een weergave die al op het toestel stond. */
function open(path: string, stored?: string) {
  cy.viewport(360, 740);
  cy.visit(path, {
    onBeforeLoad: (win) => {
      if (stored !== undefined) win.localStorage.setItem(DISPLAY_KEY, stored);
    },
  });
  cy.waitForHydration();
}

function openApp(stored?: string) {
  open('/login', stored);
  get('email-input').type('test@voorbeeld.be');
  get('password-input').type('wachtwoord');
  get('login-button').click();
  get('home-week').should('exist');
}

function openSettings() {
  get('tab-profiel').click();
  get('settings-button').click();
  get('settings-screen').should('be.visible');
}

const expectChosen = (chosen: string) =>
  ['normal', 'black-on-white', 'white-on-black'].forEach((mode) =>
    get(`display-${mode}`).should('have.attr', 'aria-checked', String(mode === chosen)),
  );

/** Een rating van een uur geleden met een groene foto. Twee zulke ratings geven ook een topper op Home. */
function stubPhotos() {
  const rows = ['eerste', 'tweede'].map((name, index) => ({
    id: name,
    user_id: index === 0 ? 'vriend' : USER_ID,
    beer_id: 'bier',
    cafe_id: 'cafe',
    score: 4,
    review: name,
    photo_url: `${USER_ID}/${name}.jpg`,
    created_at: new Date(Date.now() - HOUR).toISOString(),
    beer: { id: 'bier', name: 'Testbier', style: 'Tripel', created_at: '2026-01-01T12:00:00Z' },
    cafe: { id: 'cafe', name: 'Testcafé', city: 'Leuven', created_at: '2026-01-01T12:00:00Z' },
    author: { username: index === 0 ? 'Vriend' : 'test' },
    rating_shares: [{ group_id: ALFA.id }],
  }));
  cy.intercept('GET', '**/rest/v1/ratings*', { body: rows });
  cy.intercept('POST', '**/storage/v1/object/sign/photos', {
    body: rows.map((row) => ({ path: row.photo_url, signedURL: '/groen', error: null })),
  });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="green"/></svg>';
  cy.intercept('GET', '**/storage/v1/groen', { headers: { 'content-type': 'image/svg+xml' }, body: svg });
}

describe('Instellingen en weergave (Story_014)', () => {
  beforeEach(() => {
    stubBackend();
    cy.intercept('POST', '**/auth/v1/logout*', { statusCode: 204 });
  });

  it('AC1: het tandwiel opent Instellingen, dat geen tab is, en de pijl en de browser gaan terug naar Profiel', () => {
    openApp();
    openSettings();
    cy.location('pathname').should('eq', '/instellingen');
    cy.get('[data-testid="tab-bar"] [role="tab"]').should('have.length', 5);
    get('tab-profiel').should('have.attr', 'aria-selected', 'true');
    get('settings-back').click();
    cy.location('pathname').should('eq', '/profiel');
    get('profile-username').should('be.visible');
    get('settings-button').click();
    get('settings-screen').should('be.visible');
    cy.go('back');
    get('profile-username').should('be.visible');
  });

  it('AC2, AC3: elke keuze geldt meteen voor de pagina, de tabbalk en de themakleur, en blijft na herladen en uitloggen', () => {
    openApp();
    pageBackground().should('eq', NORMAL_BACKGROUND);
    openSettings();
    expectChosen('normal');
    cy.get('[role="radiogroup"]').should('have.attr', 'aria-label', 'Weergave');

    MODES.forEach((mode) => {
      get(`display-${mode}`).click();
      expectChosen(mode);
      pageBackground().should('eq', PAPER[mode]);
      get('tab-bar').should('have.css', 'background-color', PAPER[mode]);
      cy.document().its('head').find('meta[name="theme-color"]').should('have.attr', 'content', mode === 'black-on-white' ? '#FFFFFF' : '#000000');
      cy.reload();
      cy.waitForHydration();
      expectChosen(mode);
      pageBackground().should('eq', PAPER[mode]);
    });

    get('tab-profiel').click();
    get('logout-button').click();
    get('login-button').should('be.visible');
    pageBackground().should('eq', PAPER['white-on-black']);
    expectOnlyBlackAndWhite();
    storedMode().should('eq', 'white-on-black');
  });

  it('AC2: na Normaal is het uiterlijk weer zoals voorheen', () => {
    openApp('white-on-black');
    openSettings();
    get('display-normal').click();
    pageBackground().should('eq', NORMAL_BACKGROUND);
    get('tab-index').click();
    get('home-week').should('have.css', 'background-color', NORMAL_ACCENT);
  });

  it('BR-48: het account verwijderen wist de keuze niet', () => {
    cy.intercept('POST', '**/rest/v1/rpc/delete_account*', { statusCode: 204 });
    cy.intercept('POST', '**/storage/v1/object/list/**', { body: [] });
    openApp('black-on-white');
    get('tab-profiel').click();
    get('delete-account-button').click();
    get('delete-confirm-input').type('VERWIJDER');
    get('delete-confirm-button').click();
    get('login-button').should('be.visible');
    pageBackground().should('eq', PAPER['black-on-white']);
    storedMode().should('eq', 'black-on-white');
  });

  it('BR-48: ingevulde velden op een ander scherm blijven staan bij een andere keuze', () => {
    openApp();
    get('tab-toevoegen').click();
    get('review-input').type('Lekker fris');
    get('star-4').click();
    get('cafe-search').type('De Kroeg');
    openSettings();
    get('display-black-on-white').click();
    get('tab-toevoegen').click();
    get('review-input').should('have.value', 'Lekker fris');
    get('star-4').should('have.attr', 'aria-checked', 'true');
    get('cafe-search').should('have.value', 'De Kroeg');
    get('save-rating-button').should('have.css', 'background-color', 'rgb(0, 0, 0)');
  });

  ['paars', ''].forEach((value) => {
    it(`AC9: de ongeldige bewaarde waarde "${value}" geeft Normaal, zonder crash`, () => {
      open('/login', value);
      get('login-button').should('be.visible').and('have.css', 'background-color', NORMAL_ACCENT);
      pageBackground().should('eq', NORMAL_BACKGROUND);
    });
  });

  it('AC9: weigert de browser de opslag, dan geldt de keuze tot de app sluit', () => {
    openApp();
    openSettings();
    cy.window().then((win) => cy.stub(win.Storage.prototype, 'setItem').throws(new Error('vol')));
    get('display-black-on-white').click();
    expectChosen('black-on-white');
    pageBackground().should('eq', PAPER['black-on-white']);
  });

  it('AC5: een fout, een gekozen groep, een score en een melding zijn ook in Normaal zonder kleur te herkennen', () => {
    /** Het icoon is één teken uit het lettertype van Ionicons. */
    const icon = 'div[aria-hidden="true"]';
    open('/login');
    get('login-button').click();
    get('login-error').parent().parent().find(icon).should('be.visible');
    openApp();
    get('feed-period-all').find(icon).should('exist');
    get('tab-toevoegen').click();
    get(`group-chip-${ALFA.id}`).find(icon).should('exist');
    get(`group-chip-${ALFA.id}`).click().find(icon).should('not.exist');
    get('star-4').click();
    cy.contains('4/5 · Heel goed').should('be.visible');
    get('tab-mijn-ratings').click();
    get('ratings-sort-score').find(icon).should('exist');
    get('ratings-sort-recent').find(icon).should('not.exist');
  });
});

MODES.forEach((mode) => {
  describe(`Alleen zwart en wit in ${mode} (Story_014, AC4 en AC6)`, () => {
    beforeEach(stubBackend);

    it('login, registreren met een fout en privacy', () => {
      open('/login', mode);
      get('login-button').should('be.visible');
      expectOnlyBlackAndWhite();
      get('login-button').click();
      get('login-error').should('be.visible');
      expectOnlyBlackAndWhite();
      get('switch-mode-button').click();
      get('username-input').type('test');
      get('email-input').type('a@b.be');
      get('password-input').type('geheim123');
      cy.contains('naam@voorbeeld.be').should('be.visible');
      get('register-button').click();
      get('consent-error').should('be.visible');
      expectOnlyBlackAndWhite();
      get('consent-checkbox').click();
      expectOnlyBlackAndWhite();
      get('privacy-link').click();
      get('privacy-screen').should('be.visible').and('contain.text', 'De weergave die je kiest bij Instellingen.');
      expectOnlyBlackAndWhite();
    });

    it('Home met foto\'s in kleur, het laadscherm en de offline balk', () => {
      stubPhotos();
      openApp(mode);
      get('top-beer-1').should('exist');
      get('active-friend-vriend').should('exist');
      cy.get('[data-testid="feed-card-photo"] img').should('have.length', 2).each(($photo) => {
        for (let element = $photo[0]; element !== document.body && element.parentElement !== null; element = element.parentElement) {
          expect(getComputedStyle(element).filter, 'filter').to.equal('none');
          expect(getComputedStyle(element).opacity, 'opacity').to.equal(element === $photo[0] ? getComputedStyle($photo[0]).opacity : '1');
        }
      });
      expectOnlyBlackAndWhite();

      cy.window().then((win) => {
        Object.defineProperty(win.navigator, 'onLine', { configurable: true, get: () => false });
        win.dispatchEvent(new win.Event('offline'));
      });
      get('offline-banner').should('contain.text', 'Geen internet');
      expectOnlyBlackAndWhite();
      get('tab-mijn-ratings').click();
      get('rating-card').should('have.length', 2);
      expectOnlyBlackAndWhite();
    });

    it('het laadscherm en een lege lijst', () => {
      cy.intercept('GET', '**/rest/v1/ratings*', { delay: 4000, body: [] });
      open('/login', mode);
      get('email-input').type('test@voorbeeld.be');
      get('password-input').type('wachtwoord');
      get('login-button').click();
      get('home-skeleton').should('be.visible');
      expectOnlyBlackAndWhite();
      cy.contains('Nog geen toppers deze week').should('exist');
      expectOnlyBlackAndWhite();
    });

    it('Toevoegen met een keuze, een fout en een knop die bezig is', () => {
      cy.intercept('POST', '**/rest/v1/beers*', { delay: 3000, statusCode: 400, body: { message: 'x' } });
      openApp(mode);
      get('tab-toevoegen').click();
      get('beer-search').type('Nieuwbier');
      get('beer-add').should('be.visible');
      expectOnlyBlackAndWhite();
      get('beer-add').click();
      get('new-beer-abv').type('abc');
      get('new-beer-confirm').click();
      expectOnlyBlackAndWhite();
      get('new-beer-abv').clear();
      get('new-beer-confirm').click();
      get('beer-selected').should('have.attr', 'aria-label').and('contain', 'gekozen');
      get('star-3').click();
      get(`group-chip-${ALFA.id}`).click();
      get('save-rating-button').click();
      get('save-rating-button').find('[role="progressbar"]').should('exist');
      get('photo-gallery').should('have.css', 'border-style', 'dashed');
      expectOnlyBlackAndWhite();
      get('rating-error').should('be.visible');
      expectOnlyBlackAndWhite();
    });

    it('Groepen, een melding, en het groepsdetail met de QR-code zwart op wit', () => {
      openApp(mode);
      get('tab-groepen').click();
      get('group-list').should('be.visible');
      get('join-button').click();
      get('join-error').should('be.visible');
      get('new-group-button').click();
      expectOnlyBlackAndWhite();
      get(`group-card-${ALFA.id}`).click();
      get('group-invite-button').click();
      get('group-qr').scrollIntoView();
      expectOnlyBlackAndWhite();
      cy.get('[data-testid="group-qr"] svg').then(($svg) => {
        expect($svg.find('rect').last().css('fill'), 'achtergrond').to.equal('rgb(255, 255, 255)');
        expect($svg.find('path').css('stroke'), 'blokjes').to.equal('rgb(0, 0, 0)');
      });
      get('group-members-button').click();
      get('group-members').should('be.visible').should(($card) => {
        const style = getComputedStyle($card[0]);
        expect([style.backgroundColor, style.borderTopWidth]).to.deep.equal([mode === 'black-on-white' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)', '2px']);
      });
      get('group-members-close').click();
      get('copy-code-button').click();
      get('group-toast').should('be.visible');
      expectOnlyBlackAndWhite();
    });

    it('Profiel, naam wijzigen, Instellingen en account verwijderen', () => {
      openApp(mode);
      get('tab-profiel').click();
      expectOnlyBlackAndWhite();
      get('username-edit').click();
      get('profile-username-input').clear();
      get('username-save').click();
      cy.contains('3 tot 30').should('exist');
      expectOnlyBlackAndWhite();
      get('settings-button').click();
      expectOnlyBlackAndWhite();
      get('settings-back').click();
      get('delete-account-button').click();
      get('delete-confirm-button').should('have.css', 'border-style', 'dashed').and('have.css', 'opacity', '1');
      expectOnlyBlackAndWhite();
    });

    it('BR-50: met Tab is de focus overal zichtbaar, en de pijltjes en de spatiebalk kiezen', () => {
      const expectRing = (testId: string) => {
        cy.focused().should('have.attr', 'data-testid', testId);
        cy.get('[data-testid="focus-ring"]').should('have.length', 1).and('be.visible');
      };
      open('/login', mode);
      get('email-input').click();
      cy.get('[data-testid="focus-ring"]').should('be.visible');
      ['password-input', 'login-button', 'switch-mode-button'].forEach((testId) => {
        pressKey('Tab');
        expectRing(testId);
      });

      openApp();
      get('tab-profiel').click();
      get('settings-button').focus();
      expectRing('settings-button');
      get('settings-button').click();
      get('settings-back').focus();
      expectRing('settings-back');
      // Sinds Story_027 staat de kaart Profiel bovenaan.
      pressKey('Tab');
      expectRing('settings-username');
      pressKey('Tab');
      expectRing('settings-photo');
      pressKey('Tab');
      expectRing(`display-${mode}`);
      pressKey(mode === 'black-on-white' ? 'ArrowUp' : 'ArrowDown');
      expectChosen('normal');
      cy.focused().should('have.attr', 'data-testid', 'display-normal');
      pressKey('ArrowDown');
      expectChosen('black-on-white');
      expectRing('display-black-on-white');
      // Sinds Story_015 staat de taalkeuze tussen de weergave en de tabbalk.
      pressKey('Tab');
      expectRing('settings-language-nl');
      // Sinds Story_026 staat de uitleg er ook nog tussen.
      pressKey('Tab');
      expectRing('settings-intro');
      pressKey('Tab');
      expectRing('tab-index');
      get('star-1').should('not.exist');
      get('tab-toevoegen').focus();
      expectRing('tab-toevoegen');
      // N54: de rand is een cirkel rond de knop zelf.
      get('focus-ring').should('have.css', 'border-radius', '32px').then(($ring) => {
        const { width, height } = $ring[0].getBoundingClientRect();
        expect([width, height]).to.deep.equal([64, 64]);
      });
      get('tab-toevoegen').click();
      get('star-2').focus();
      pressKey(' ');
      get('star-2').should('have.attr', 'aria-checked', 'true');
      pressKey('ArrowDown');
      get('star-3').should('have.attr', 'aria-checked', 'true');
      expectRing('star-3');
    });
  });
});

describe('Tekst past in haar vak (Story_014, AC7)', () => {
  /** Een lang woord kan aan beide kanten uitsteken. Daarom telt de plaats van de letters zelf, niet die van het element. */
  const expectTextInside = ($box: JQuery<HTMLElement>, text: string) => {
    const box = $box[0].getBoundingClientRect();
    const element = $box.find('*').toArray().find((child) => child.children.length === 0 && child.textContent === text);
    expect(element, `tekst "${text}"`).to.not.equal(undefined);
    if (element === undefined) return;
    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    const letters = range.getBoundingClientRect();
    expect(letters.width, text).to.be.greaterThan(0);
    expect(letters.left, `links van "${text}"`).to.be.at.least(box.left - 0.5);
    expect(letters.right, `rechts van "${text}"`).to.be.at.most(box.right + 0.5);
  };

  ['normal', ...MODES].forEach((mode) => {
    it(`N51: een lange naam en een lang café bij "Nu actief" zijn niet afgekapt in ${mode}`, () => {
      stubBackend();
      cy.intercept('GET', '**/rest/v1/ratings*', {
        body: [
          {
            id: 'lang',
            user_id: 'vriend',
            beer_id: 'bier',
            cafe_id: 'cafe',
            score: 4,
            created_at: new Date(Date.now() - HOUR).toISOString(),
            beer: { id: 'bier', name: 'Testbier', created_at: '2026-01-01T12:00:00Z' },
            cafe: { id: 'cafe', name: 'Brouwerijcafé', city: 'Leuven', created_at: '2026-01-01T12:00:00Z' },
            author: { username: 'Bartholomeus_Wit' },
            rating_shares: [{ group_id: ALFA.id }],
          },
        ],
      });
      openApp(mode);
      get('active-friend-vriend').should(($friend) => {
        expectTextInside($friend, 'Bartholomeus_Wit');
        expectTextInside($friend, 'Brouwerijcafé');
      });
    });
  });

  it('N52: het formulier "Nieuw bier" schuift niet opzij als je het alcohol typt', () => {
    stubBackend();
    openApp();
    get('tab-toevoegen').click();
    get('beer-search').type('Nieuw');
    get('beer-add').click();
    get('new-beer-abv').type('10,5');
    get('new-beer-abv').should(($input) => {
      const input = $input[0].getBoundingClientRect();
      const box = $input[0].parentElement?.getBoundingClientRect();
      expect(input.right).to.be.at.most(box?.right ?? 0);
      expect($input[0].scrollWidth, 'het getal past in het veld').to.be.at.most($input[0].clientWidth);
    });
    get('new-beer-name').then(($input) => {
      expect($input[0].getBoundingClientRect().left).to.be.at.least(0);
      let parent = $input[0].parentElement ?? undefined;
      while (parent !== undefined) {
        expect(parent.scrollLeft, 'niets is opzij geschoven').to.equal(0);
        parent = parent.parentElement ?? undefined;
      }
    });
  });
});

describe('Raakvlak (Story_014, AC8)', () => {
  it('elke knop in Instellingen en op Profiel heeft een naam, een rol en is minstens 48 bij 48', () => {
    stubBackend();
    openApp();
    get('tab-profiel').click();
    const check = () =>
      cy.get('[role="button"], [role="radio"], [role="tab"], [role="link"]').filter(':visible').each(($control) => {
        const { width, height } = $control[0].getBoundingClientRect();
        expect(Math.min(width, height), $control.attr('aria-label')).to.be.at.least(48);
        expect($control.attr('aria-label')).to.match(/\S/);
      });
    check();
    get('settings-button').click();
    check();
  });
});

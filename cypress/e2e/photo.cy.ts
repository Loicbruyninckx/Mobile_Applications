import { stubBackend } from '../support/fakeBackend';
import { choosePhoto, GPS_MARKER } from '../support/photo';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const SIGNED_PHOTO = '/icon-192.png';
const BEER = { id: 'bier', name: 'Testbier', created_at: '2026-01-01T12:00:00Z' };

function openToevoegen() {
  stubBackend();
  cy.intercept('GET', '**/rest/v1/beers*', { body: [BEER] });
  cy.intercept('POST', '**/rest/v1/rating_shares*', { statusCode: 201, body: [] });
  cy.intercept('POST', '**/storage/v1/object/photos/**', { body: { Id: 'x', Key: 'photos/x' } }).as('upload');
  cy.intercept('DELETE', '**/storage/v1/object/photos', { body: [] }).as('remove');
  saveRatingReplies(201);
  cy.viewport(360, 740);
  cy.visit('/login');
  cy.waitForHydration();
  cy.get('[data-testid="email-input"]').type('test@voorbeeld.be');
  cy.get('[data-testid="password-input"]').type('wachtwoord');
  cy.get('[data-testid="login-button"]').click();
  cy.get('[data-testid="tab-toevoegen"]').click();
}

function saveRatingReplies(statusCode: number) {
  const row = { id: 'nieuw', user_id: USER_ID, beer_id: 'bier', score: 4, created_at: '2026-01-01T12:00:00Z' };
  cy.intercept('POST', '**/rest/v1/ratings*', { statusCode, body: statusCode === 201 ? row : { message: 'fout' } }).as('save');
}

function fillForm() {
  cy.get('[data-testid="beer-search"]').type('Testbier');
  cy.get('[data-testid="beer-result"]').first().click();
  cy.get('[data-testid="star-4"]').click();
}

const post = () => cy.get('[data-testid="save-rating-button"]').click();

describe('Foto bij een rating (Story_003 en Story_004)', () => {
  beforeEach(openToevoegen);

  it('AC1, AC5: uploadt een kleine JPEG zonder gps in de eigen map en bewaart alleen het pad', () => {
    fillForm();
    choosePhoto();
    post();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    cy.get('[data-testid="photo-preview"]').should('not.exist');

    cy.wait('@upload').then(({ request }) => {
      const path = decodeURIComponent(new URL(request.url).pathname).split('/object/photos/')[1];
      expect(path).to.match(new RegExp(`^${USER_ID}/[0-9a-f-]{36}\\.jpg$`));
      expect(request.headers['content-type']).to.equal('image/jpeg');

      const body = Cypress.Buffer.from(request.body);
      expect([body[0], body[1]], 'begin van een JPEG').to.deep.equal([0xff, 0xd8]);
      expect(body.includes(GPS_MARKER), 'gps-gegevens').to.equal(false);
      cy.window()
        .then((win) => win.createImageBitmap(new win.Blob([body])))
        .then((bitmap) => expect([bitmap.width, bitmap.height]).to.deep.equal([1280, 640]));
      cy.wait('@save').its('request.body.photo_url').should('eq', path);
    });
    cy.get('@remove.all').should('have.length', 0);
  });

  it('AC2: na "Verwijder foto" wordt de rating zonder foto gepost', () => {
    fillForm();
    choosePhoto();
    cy.get('[data-testid="photo-remove"]').click();
    cy.get('[data-testid="photo-preview"]').should('not.exist');
    post();
    cy.wait('@save').its('request.body').should('not.have.property', 'photo_url');
    cy.get('@upload.all').should('have.length', 0);
  });

  it('een nieuwe foto vervangt de vorige: alleen de laatste wordt geüpload', () => {
    fillForm();
    choosePhoto();
    const preview = () => cy.get('[data-testid="photo-preview"]').should('have.length', 1).find('img');
    preview()
      .invoke('attr', 'src')
      .then((firstPhoto) => {
        choosePhoto(800);
        // Het eerste voorbeeld staat er al. Zonder deze controle post de test soms voor de tweede foto er is.
        preview().should('have.attr', 'src').and('not.equal', firstPhoto);
      });
    post();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
    cy.wait('@upload').then(({ request }) => {
      cy.window()
        .then((win) => win.createImageBitmap(new win.Blob([Cypress.Buffer.from(request.body)])))
        .then((bitmap) => expect(bitmap.width, 'breedte van de tweede foto').to.equal(800));
    });
    cy.get('@upload.all').should('have.length', 1);
  });

  it('mislukt alleen het delen, dan blijven de rating en de foto bestaan, met een melding', () => {
    cy.intercept('POST', '**/rest/v1/rating_shares*', { statusCode: 500, body: { message: 'fout' } });
    fillForm();
    choosePhoto();
    post();
    cy.get('[data-testid="rating-toast"]').should('contain.text', 'Je rating is opgeslagen, maar delen');
    cy.wait('@save').its('request.body').should('have.property', 'photo_url');
    cy.get('@remove.all').should('have.length', 0);
  });

  [
    { result: 'lukt', statusCode: 200 },
    { result: 'mislukt', statusCode: 500 },
  ].forEach(({ result, statusCode }) => {
    it(`AC2: tijdens het posten liggen de foto en "Sluiten" vast, ook als de upload ${result}`, () => {
      const locked = ['photo-remove', 'photo-gallery', 'rating-close'];
      cy.intercept('POST', '**/storage/v1/object/photos/**', { delay: 3000, statusCode, body: { Id: 'x', Key: 'photos/x' } }).as('slowUpload');
      fillForm();
      choosePhoto();
      post();
      locked.forEach((id) => {
        cy.get(`[data-testid="${id}"]`).should('have.attr', 'aria-disabled', 'true').click({ force: true });
      });
      cy.get('[data-testid="photo-preview"]').should('exist');
      cy.get('[data-testid="beer-selected"]').should('exist');

      cy.wait('@slowUpload');
      if (statusCode === 200) {
        cy.wait('@save').its('request.body').should('have.property', 'photo_url');
        cy.get('[data-testid="rating-toast"]').should('contain.text', 'opgeslagen');
      } else {
        cy.get('[data-testid="rating-error"]').should('contain.text', 'Je foto kon niet geüpload worden');
        cy.get('[data-testid="photo-remove"]').should('not.have.attr', 'aria-disabled');
        cy.get('[data-testid="photo-remove"]').click();
        cy.get('[data-testid="photo-preview"]').should('not.exist');
      }
      cy.get('[data-testid="photo-gallery"]').should('not.have.attr', 'aria-disabled');
      cy.get('[data-testid="rating-close"]').should('not.have.attr', 'aria-disabled');
    });
  });

  it('AC7: annuleren verandert niets en geeft geen fout', () => {
    fillForm();
    cy.get('[data-testid="photo-gallery"]').click();
    cy.get('[data-testid="file-input"]').trigger('cancel', { force: true });
    cy.get('[data-testid="file-input"]').should('not.exist');
    cy.get('[data-testid="photo-error"]').should('not.exist');
    cy.get('[data-testid="photo-preview"]').should('not.exist');
    cy.get('[data-testid="beer-selected"]').should('exist');
  });

  it('AC8: mislukt de upload, dan is er geen rating en blijft het formulier ingevuld', () => {
    cy.intercept('POST', '**/storage/v1/object/photos/**', { statusCode: 500, body: { message: 'fout' } });
    fillForm();
    choosePhoto();
    post();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Je foto kon niet geüpload worden');
    cy.get('[data-testid="photo-preview"]').should('exist');
    cy.get('[data-testid="beer-selected"]').should('exist');
    cy.get('@save.all').should('have.length', 0);
  });

  it('AC9: mislukt de rating, dan verdwijnt de foto weer', () => {
    saveRatingReplies(500);
    fillForm();
    choosePhoto();
    post();
    cy.get('[data-testid="rating-error"]').should('contain.text', 'Rating opslaan mislukt');
    cy.wait('@save').then(({ request }) => {
      cy.wait('@remove').its('request.body.prefixes').should('deep.equal', [request.body.photo_url]);
    });
    cy.get('[data-testid="photo-preview"]').should('exist');
  });

  it('een onleesbaar bestand geeft meteen een melding', () => {
    cy.get('[data-testid="photo-gallery"]').click();
    cy.get('[data-testid="file-input"]').selectFile(
      { contents: Cypress.Buffer.from('geen foto'), fileName: 'stuk.jpg', mimeType: 'image/jpeg' },
      { force: true },
    );
    cy.get('[data-testid="photo-error"]').should('contain.text', 'kon niet geopend worden');
    cy.get('[data-testid="photo-preview"]').should('not.exist');
  });

  it('Story_004 AC5: op web staat alleen "Kies uit galerij"', () => {
    cy.get('[data-testid="photo-gallery"]').should('have.attr', 'aria-label', 'Kies uit galerij');
    cy.get('[data-testid="photo-camera"]').should('not.exist');
  });

  it('AC1, AC10: Mijn ratings en de feed tonen de foto, en een onbereikbare foto gewoon niet', () => {
    const rows = ['goed', 'kapot', 'geweigerd'].map((name, index) => ({
      id: name,
      user_id: USER_ID,
      beer_id: 'bier',
      score: 5 - index,
      review: name,
      photo_url: `${USER_ID}/${name}.jpg`,
      created_at: '2026-01-01T12:00:00Z',
      beer: BEER,
      author: { username: 'test' },
      rating_shares: [{ group_id: 'groep-a' }],
    }));
    cy.intercept('GET', '**/rest/v1/ratings*', { body: rows });
    cy.intercept('POST', '**/storage/v1/object/sign/photos', {
      body: [
        { path: rows[0].photo_url, signedURL: '/goed', error: null },
        { path: rows[1].photo_url, signedURL: '/kapot', error: null },
        { path: rows[2].photo_url, signedURL: null, error: 'Either the object does not exist or you do not have access to it' },
      ],
    });
    cy.request({ url: SIGNED_PHOTO, encoding: 'binary' }).then(({ body }) => {
      const png = Cypress.Buffer.from(body, 'binary');
      cy.intercept('GET', '**/storage/v1/goed', (req) =>
        req.reply({ headers: { 'content-type': 'image/png' }, body: png.buffer.slice(png.byteOffset, png.byteOffset + png.length) }),
      );
    });
    cy.intercept('GET', '**/storage/v1/kapot', { statusCode: 400, body: '' });

    [
      ['tab-mijn-ratings', 'rating-card'],
      ['tab-index', 'feed-card'],
    ].forEach(([tab, card]) => {
      cy.get(`[data-testid="${tab}"]`).click();
      cy.get(`[data-testid="${card}"]`).should('have.length', 3);
      cy.contains(`[data-testid="${card}"]`, 'goed').find('[aria-label="Foto van Testbier"]').scrollIntoView().should('be.visible');
      cy.contains(`[data-testid="${card}"]`, 'kapot').find(`[data-testid="${card}-photo"]`).should('not.exist');
      cy.contains(`[data-testid="${card}"]`, 'geweigerd').find(`[data-testid="${card}-photo"]`).should('not.exist');
    });
  });
});

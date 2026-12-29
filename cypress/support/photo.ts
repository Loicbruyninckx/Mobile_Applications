export const GPS_MARKER = 'GPS-GEHEIM';

/** Maakt een echte JPEG, dubbel zo breed als hoog, met een herkenbaar Exif-blok erin, zoals een gsm er een met gps-gegevens maakt. */
function jpegWithGps(width: number) {
  return cy.document().then((doc) => {
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = width / 2;
    canvas.getContext('2d')?.fillRect(0, 0, width, width / 2);
    const jpeg = Cypress.Buffer.from(canvas.toDataURL('image/jpeg').split(',')[1], 'base64');
    const exif = Cypress.Buffer.from(`Exif\0\0${GPS_MARKER}`, 'latin1');
    const header = Cypress.Buffer.from([0xff, 0xe1, 0, exif.length + 2]);
    return Cypress.Buffer.from([...jpeg.subarray(0, 2), ...header, ...exif, ...jpeg.subarray(2)]);
  });
}

/** Tikt op een knop die de galerij opent en kiest daar een echte foto (Story_003, Story_016 en Story_017). */
export function pickPhotoWith(buttonTestId: string, width = 2000) {
  jpegWithGps(width).then((contents) => {
    cy.get(`[data-testid="${buttonTestId}"]`).click();
    cy.get('[data-testid="file-input"]').selectFile({ contents, fileName: 'bier.jpg', mimeType: 'image/jpeg' }, { force: true });
  });
}

export function choosePhoto(width = 2000) {
  pickPhotoWith('photo-gallery', width);
  cy.get('[data-testid="photo-preview"]').should('exist');
}

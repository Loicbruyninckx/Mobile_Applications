export type HighContrastMode = 'black-on-white' | 'white-on-black';

export const DISPLAY_KEY = 'bierapp.display-mode';
export const BLACK = 'rgb(0, 0, 0)';
export const WHITE = 'rgb(255, 255, 255)';
export const PAPER: Record<HighContrastMode, string> = { 'black-on-white': WHITE, 'white-on-black': BLACK };

const NOTHING = 'rgba(0, 0, 0, 0)';
const SIDES = ['top', 'right', 'bottom', 'left'];

const hasOwnText = (element: Element) =>
  Array.from(element.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim() !== '');

/** De kleur achter een element: de eerste ouder met een vlak. */
function backgroundBehind(element: Element, win: Window): string {
  let current: Element | undefined = element;
  while (current !== undefined) {
    const color = win.getComputedStyle(current).backgroundColor;
    if (color !== NOTHING) return color;
    current = current.parentElement ?? undefined;
  }
  return NOTHING;
}

/** Ligt er een kind met een eigen vlak helemaal over? Dan ziet niemand de kleur, zoals bij de lagen van de navigatie. */
function isCovered(element: Element, win: Window): boolean {
  const { top, left, right, bottom } = element.getBoundingClientRect();
  return Array.from(element.querySelectorAll('*')).some((child) => {
    const box = child.getBoundingClientRect();
    const isOver = box.top <= top && box.left <= left && box.right >= right && box.bottom >= bottom;
    return isOver && [BLACK, WHITE].includes(win.getComputedStyle(child).backgroundColor);
  });
}

/** Zoekt wat niet mag in zwart-wit: een andere kleur dan zwart of wit, doorzichtigheid, schaduw, of tekst in de kleur van haar vlak. */
function findProblems(element: Element, win: Window): string[] {
  const style = win.getComputedStyle(element);
  const problems: string[] = [];
  const expectBlackOrWhite = (what: string, color: string) => {
    if (![BLACK, WHITE].includes(color)) problems.push(`${what} ${color}`);
  };

  if (style.backgroundColor !== NOTHING && !isCovered(element, win)) expectBlackOrWhite('achtergrond', style.backgroundColor);
  SIDES.forEach((side) => {
    if (parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0) {
      expectBlackOrWhite('rand', style.getPropertyValue(`border-${side}-color`));
    }
  });
  if (hasOwnText(element) || element.matches('input, textarea')) {
    expectBlackOrWhite('tekst', style.color);
    if (style.color === backgroundBehind(element, win)) problems.push('onleesbaar: tekst en vlak zijn gelijk');
  }
  if (style.opacity !== '1') problems.push(`doorzichtig ${style.opacity}`);
  if (style.boxShadow !== 'none') problems.push(`schaduw ${style.boxShadow}`);
  if (element.matches('input, textarea') && element.getAttribute('placeholder')) problems.push('grijze voorbeeldtekst');
  return problems.map((problem) => `${problem} in "${element.textContent?.slice(0, 40)}"`);
}

/**
 * Controleert elk zichtbaar element van het scherm in een zwart-witte weergave (Story_014, BR-49).
 * Foto's zijn uitgezonderd (BR-52). De QR-code is een svg met alleen zwart en wit en heeft een eigen test.
 */
export function expectOnlyBlackAndWhite() {
  cy.get('body').should(($body) => {
    const win = $body[0].ownerDocument.defaultView ?? window;
    const elements = [$body[0], ...$body.find('#root *').toArray()].filter(
      (element) => element.getClientRects().length > 0 && element.closest('svg, img') === null && !element.matches('[style*="background-image"]'),
    );
    expect(elements.length, 'elementen op het scherm').to.be.greaterThan(10);
    expect(elements.flatMap((element) => findProblems(element, win))).to.deep.equal([]);
  });
}

/** Alle tekst past in de breedte van het scherm, behalve in een rij die opzij schuift, zoals de chips en de toppers. */
export function expectTextFitsWidth(screenTestId: string) {
  cy.get(`[data-testid="${screenTestId}"]`).should(($screen) => {
    const win = $screen[0].ownerDocument.defaultView ?? window;
    const isInRow = (element: Element): boolean => {
      for (let parent = element.parentElement; parent && parent !== $screen[0]; parent = parent.parentElement) {
        if (['auto', 'scroll'].includes(win.getComputedStyle(parent).overflowX)) return true;
      }
      return false;
    };
    const outside = $screen
      .find('*')
      .toArray()
      .filter((element) => element.getClientRects().length > 0 && hasOwnText(element) && !isInRow(element))
      .filter((element) => element.getBoundingClientRect().right > win.innerWidth || element.getBoundingClientRect().left < 0)
      .map((element) => element.textContent?.slice(0, 40));
    expect(outside, `tekst buiten het scherm van ${win.innerWidth} breed`).to.deep.equal([]);
    expect($screen[0].scrollWidth, 'het scherm schuift niet opzij').to.be.at.most($screen[0].clientWidth);
  });
}

/** Drukt echt op een toets, via de browser zelf. Alleen zo verplaatst Tab de focus zoals bij een gebruiker. */
export function pressKey(key: 'Tab' | 'ArrowDown' | 'ArrowUp' | 'Enter' | ' ') {
  const codes = { Tab: ['Tab', 9], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38], Enter: ['Enter', 13], ' ': ['Space', 32] } as const;
  const [code, windowsVirtualKeyCode] = codes[key];
  cy.log(`toets ${code}`);
  // Alleen met `text` klikt Enter op een knop, zoals bij een gebruiker.
  const text = key === 'Enter' ? '\r' : undefined;
  [text === undefined ? 'rawKeyDown' : 'keyDown', 'keyUp'].forEach((type) => {
    const params = { type, key, code, windowsVirtualKeyCode, ...(type === 'keyDown' ? { text } : {}) };
    cy.then(() => Cypress.automation('remote:debugger:protocol', { command: 'Input.dispatchKeyEvent', params }));
  });
}

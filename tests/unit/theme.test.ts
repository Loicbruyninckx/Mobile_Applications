import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { palettes, type DisplayMode } from '../../src/theme/colors';

const HIGH_CONTRAST: DisplayMode[] = ['black-on-white', 'white-on-black'];

/** Alle codebestanden van de app, behalve het thema zelf. */
function appFiles(): string[] {
  return ['app', 'src', '.storybook'].flatMap((folder) =>
    readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .map((file) => join(folder, file).replaceAll('\\', '/'))
      .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('src/theme/')),
  );
}

const filesWith = (pattern: RegExp) => appFiles().filter((file) => pattern.test(readFileSync(file, 'utf8')));

describe('Kleuren (Story_014)', () => {
  it.each(HIGH_CONTRAST)('BR-49: %s heeft alleen zuiver zwart en wit', (mode) => {
    expect(new Set(Object.values(palettes[mode]))).toEqual(new Set(['#000000', '#FFFFFF']));
  });

  it.each(HIGH_CONTRAST)('%s: tekst valt op tegen elk vlak waar ze op staat', (mode) => {
    const { background, surface, surfaceRaised, text, textSecondary, textMuted, border, accent, error, warning, success, onAccent } =
      palettes[mode];
    const ink = [text, textSecondary, textMuted, border, accent, error, warning, success];
    const paper = [background, surface, surfaceRaised, onAccent];
    expect(new Set(ink).size).toBe(1);
    expect(new Set(paper).size).toBe(1);
    expect(ink[0]).not.toBe(paper[0]);
  });

  it('BR-52: de QR-code is in elke weergave zwart op wit', () => {
    Object.values(palettes).forEach(({ qrDark, qrLight }) => expect([qrDark, qrLight]).toEqual(['#000000', '#FFFFFF']));
  });

  it('BR-53: buiten src/theme staat geen losse kleur', () => {
    expect(appFiles().length).toBeGreaterThan(80);
    expect(filesWith(/['"`]#[0-9a-f]{3,8}['"`]|\b(rgb|hsl)a?\(/i)).toEqual([]);
    const withNamedColor = filesWith(/color\w*\s*[:=]\s*\{?\s*['"](?!transparent)[a-z]+['"]/i);
    // Een story mag een voorbeeldkleur tonen, want die staat niet in de app.
    expect(withNamedColor.filter((file) => !file.endsWith('.stories.tsx'))).toEqual([]);
  });

  it('BR-53: schermen en componenten nemen de kleuren van de gekozen weergave, nooit een vast palet', () => {
    const usesPalette = /import (?!type)[^;]*\b(palettes|colors)\b[^;]*theme\/colors/;
    expect(filesWith(usesPalette)).toEqual(['src/hooks/DisplayModeProvider.tsx', 'src/hooks/useTheme.ts']);
  });

  it.each(HIGH_CONTRAST)('de webpagina gebruikt voor %s dezelfde kleuren', (mode) => {
    const html = readFileSync('public/index.html', 'utf8').toUpperCase();
    const rule = html.split(`[DATA-DISPLAY-MODE='${mode.toUpperCase()}'] {`)[1].split('}')[0];
    expect(rule).toContain(`--PAGE-BACKGROUND: ${palettes[mode].background}`);
    expect(rule).toContain(`--PAGE-TEXT: ${palettes[mode].text}`);
  });
});

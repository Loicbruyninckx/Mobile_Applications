import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const gitFiles = (...paths: string[]) => execFileSync('git', ['ls-files', ...paths], { encoding: 'utf8' }).split('\n').filter((file) => file !== '');
/** `git check-ignore` geeft 0 als git het pad negeert, en 1 als het dat niet doet. */
const isIgnored = (path: string) => spawnSync('git', ['check-ignore', '--quiet', '--no-index', path]).status === 0;

describe('De eisen van de opdracht in git (Story_027, AC3)', () => {
  it.each(['.claude/agents', '.github/agents'])('alle agents van %s staan in git en worden niet genegeerd', (folder) => {
    const files = readdirSync(folder).map((file) => `${folder}/${file}`);
    expect(files.filter((file) => /development|testing|story-writer/.test(file))).toHaveLength(3);
    expect(gitFiles(folder).sort()).toEqual(files.sort());
    expect(files.filter(isIgnored)).toEqual([]);
  });

  it('de documenten van .adf staan in git en worden niet genegeerd', () => {
    const files = gitFiles('.adf');
    ['project-context.md', 'architecture/architecture.md', 'work-items/bierapp-native/stories.md', 'work-items/bierapp-native/design.md'].forEach((file) =>
      expect(files).toContain(`.adf/${file}`),
    );
    expect(files.filter(isIgnored)).toEqual([]);
  });

  it('bestanden met geheime sleutels staan niet in git', () => {
    expect(gitFiles().filter((file) => /(^|\/)(\.env(\..*)?|cypress\.env\.json|.*\.(jks|keystore|p12|pem))$/.test(file) && !file.endsWith('.example'))).toEqual([]);
    expect(['.env', 'cypress.env.json'].filter(isIgnored)).toHaveLength(2);
  });
});

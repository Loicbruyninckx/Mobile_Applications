import { defineConfig } from 'vitest/config';

/** Unit tests van pure functies. De oudere tests in `tests/*.test.mjs` draaien met `node --test`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    setupFiles: ['tests/unit/setup.ts'],
  },
});

import { defineConfig } from 'vitest/config';
import solid from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solid()],
  test: {
    environment: 'jsdom',
    include: ['libraries/*/src/**/*.test.{ts,tsx}', '.storybook/**/*.test.ts', 'scripts/**/*.test.mjs'],
    passWithNoTests: true,
    // `import css from './x.css?raw'` yields the file text (vitest hands back an empty string for CSS it does not process).
    css: { include: [/\.css\?raw$/] },
  },
});

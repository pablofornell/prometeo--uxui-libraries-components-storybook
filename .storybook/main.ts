import solid from 'vite-plugin-solid';
import tailwind from '@tailwindcss/postcss';
import type { StorybookConfig } from 'storybook-solidjs-vite';
import { libraryScope, scopeRawCss } from './scope-css.ts';
import { storySort } from './theme/story-sort.ts';

const config: StorybookConfig = {
  framework: 'storybook-solidjs-vite',
  stories: [
    '../docs/**/*.mdx',
    '../libraries/*/docs/**/*.mdx',
    '../libraries/*/src/**/*.mdx',
    '../libraries/*/src/**/*.stories.@(ts|tsx)',
  ],
  // Sidebar order: Welcome, guides, then libraries A–Z with Overview first (Storybook 11 reads it here).
  storySorts: [storySort],
  // No Storybook onboarding UI: the "what's new" notification and the "Get started" checklist (sidebar widget and menu page).
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  features: { sidebarOnboardingChecklist: false, menuOnboardingChecklist: false },
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  async viteFinal(config) {
    const postcss = typeof config.css?.postcss === 'object' ? config.css.postcss : {};
    return {
      ...config,
      // storybook-solidjs-vite does not add the Solid compiler itself.
      plugins: [...(config.plugins ?? []), solid(), scopeRawCss()],
      // Tailwind v4 (plan D16) runs first: it only expands files that `@import "tailwindcss"`;
      // the scope step then scopes its utilities and reset like any other library CSS.
      css: { ...config.css, postcss: { ...postcss, plugins: [tailwind(), ...(postcss.plugins ?? []), libraryScope()] } },
    };
  },
};

export default config;

import { addons } from 'storybook/manager-api';
import { preferredAppearance, uulcsTheme } from './theme/themes.ts';

// The manager follows the OS appearance (as Storybook's default theme does); the docs pages use the
// same rule (preview.tsx `docs.theme`). The toolbar "Theme" switch drives the *libraries* only.
const appearance = preferredAppearance();
document.documentElement.dataset.uuAppearance = appearance;

addons.setConfig({
  theme: uulcsTheme(appearance),
  sidebar: { showRoots: true },
  panelPosition: 'bottom',
  enableShortcuts: true,
});

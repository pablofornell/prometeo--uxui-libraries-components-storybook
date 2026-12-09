/**
 * Sidebar order (Storybook 11 reads it from main.ts `storySorts`, no longer from preview parameters):
 * Welcome, Guides in reading order, then libraries A-Z, each with Overview first, then groups A-Z.
 *
 *   // .storybook/main.ts
 *   import { storySort } from './theme/story-sort.ts';
 *   const config: StorybookConfig = { ..., storySorts: [storySort] };
 */
export const storySort = {
  method: 'alphabetical' as const,
  order: [
    'Welcome',
    'Guides',
    ['Conventions', 'Adding a library', 'Creating a component', 'Theming & scoping', '*'],
    '*',
    ['Overview', '*'],
  ],
};

# Datum

Component library `@uulcs/datum`, documented in Storybook. Source: `prometeo-datagrip` (`src/components`), SolidJS.

- `src/ui/` the UI kit (Button, Menu, Tree, Tabs, Dialog, ...), `src/shell/` the presentational IDE shell (Shell, MainToolbar, StatusBar, ToolWindowPanel, EditorArea, AboutDialog)
- `src/grid/` the data grid and its pieces (toolbar, find, value viewer, ...), `src/grid/sql/` the pure SQL builder; `src/editor/` the CodeMirror SQL editor; `src/types.ts` the database types they share
- `src/internal/` the small modules that replace the app's stores: `actions` (registry + keymap), `settings` (`configureDatum`), `theme`, `slots`, `panes`
- `src/theme/index.css` the theme (fonts, tokens, base and component CSS), scoped to `html.lib-datum` by Storybook
- `src/assets/icons/` 346 SVG icons, `_dark` variants for the dark theme
- `docs/Overview.mdx`, `MIGRATION.md`, `NOTICE`


# Datum migration (source: prometeo-datagrip `src/components`, commit `ca302d6`)

Step T4a: `ui/` and `shell/`, the theme and the icons. Step T4b: `grid/` (with `grid/value/`) and `editor/`.

## Checklist (from `docs/migration/datum-inventory.md`)

### ui/
- [x] ActionButton, ToolbarSeparator (`state/actions` -> `internal/actions`, same API; also takes `title`/`shortcut`/`onClick` as before)
- [x] Button  - [x] Checkbox  - [x] ComboBox  - [x] CopyButton (clipboard: Tauri dropped)
- [x] Dialog  - [x] Icon (`state/theme` -> `internal/theme`)  - [x] Loading (phaseLog)
- [x] Menu (`openMenu`, `MenuHost`; action registry kept as a small library module, empty by default)
- [x] Notification (`notify`, `NotificationHost`)  - [x] Osd  - [x] SpeedSearch  - [x] Splitter
- [x] Tabs  - [x] TextField  - [x] Tooltip  - [x] Tree (`state/settings` -> `internal/settings`)
- [x] pure + tests: anchor-redirect, overflow, overflow-fit, phaseLog, speedMatch, treeSelection, menu-util, icons, clipboard

### shell/ (app-bound -> presentational)
- [x] Shell (frame: left / right / bottom docks from size props + editor area as children) and `AppFrame` (the `.dg-app` root)
- [x] MainToolbar (menu bar items, tool window buttons, window controls and search as props / callbacks)
- [x] StatusBar (path, tasks, aggregator, caret, widgets as props)
- [x] ToolWindowPanel (title, header, header actions, toolbar, body, ⋮ options as props)
- [x] EditorArea (tabs + split `PaneTree` from props; view pool kept, `renderView` prop)
- [x] Placeholders  - [x] AboutDialog (`open`/`onClose`/`info` props; logo copied from `src-tauri/icons/logo.svg`)
- [x] menus.ts, quick-switch.ts, tabMenu.ts -> sample data in `src/shell/stories-data.ts` (stories and tests only, not exported)

### Theme and assets
- [x] `src/theme/index.css` imports fonts, metrics, dark, light, styles/tokens-extra, styles/app, styles/ui, styles/shell, styles/grid, styles/value, styles/editor, styles/tint, appearance (original order; grid/value/editor were imported by their components in the app and follow shell.css here, like T4a did with ui/shell)
- [x] `styles/tint.css` (extra): the data source tint rules of tree rows and tabs, which the app keeps in features/explorer/explorer.css; plus (T4b) the `.dgc-editor.dg-ds-tinted` SQL editor rule of the same block
- [x] 9 TTF fonts, 346 SVG icons (`src/assets/icons`, with `_dark` variants), logo
- [x] theme tests: colors.test.ts, tokens.test.ts, contrast.ts

### grid/ (T4b)
- [x] DataGrid (`state/settings` -> `internal/settings`; `api/types` -> `src/types.ts`; `features/table/sql` -> `grid/sql/`; new props `onSaveValueFile` / `onLoadValueFile` passed to the value viewer)
- [x] ColumnSearchBar  - [x] DateEditor  - [x] FindBar  - [x] GridMenu  - [x] GridToolbar, GridFilterBar, GridPagingPill
- [x] LocalFilterPopup  - [x] ManageColumns  - [x] SidePanel  - [x] PendingSqlPreview (SqlPreview.tsx)  - [x] TextView (`internal/settings`)
- [x] ValueEditor (`value/files.ts` Tauri -> `onSaveFile` / `onLoadFile` props; a button is hidden when its callback is absent)
- [x] value/HexView  - [x] value/ImageView  - [x] value/JsonTree (copy: `editor/contextMenu.writeText` -> `ui/clipboard.copyText`)
- [x] pure + tests: aggregates, columnSearch, copy, dateparts, find, fkLink, format, localFilter, pending, transpose, types, viewport, virtualScroll, gridRegistry, declOrder (test), value/{bytes,hexdump,json,magic,size,window,types}
- [x] `grid/sql/sql.ts` + `sql.test.ts`, `sql.generate.test.ts`, `sql.preview.test.ts` (from `features/table/`), `grid/sql/keywords.ts` (from `features/schema-editor/keywords.ts`)

### editor/ (T4b)
- [x] SqlEditor (`state/actions` -> `internal/actions`; `state/settings` -> `internal/settings`; Ctrl+wheel zoom writes `configureDatum({ editorFontSize })` instead of `updateSettings`)
- [x] the 30 CodeMirror modules and their tests (alias, commands, complete, contextMenu, errors, execute, extras, format, frame, gutter, highlight, inspect, intentions, intentionsPopup, keywordCase, keywords, layers, lexer, navigate, schemaIndex, search, semantic, split, state, stripe, syntax, templates, types, wheelZoom); `wheelZoom` reads `EDITOR_FONT_MIN/MAX` from `internal/settings`
- [x] contextMenu: Tauri clipboard plugin + `isTauri` -> `ui/clipboard.copyText` (write) and `navigator.clipboard.readText` (paste); `writeText` still exported
- [x] search: the `import.meta.glob` of `assets/icons` -> the library's icon registry (`ui/icons.iconUrl`)

## What changed per coupling

| Coupling in the app | In the library |
|---|---|
| `state/actions` | `src/internal/actions.ts`: a verbatim copy (registry, keymap dispatcher, `registerAction`, `getAction`, `runAction`, `isActionEnabled`, `actionShortcut`, `listActions`, `installKeymap`). Empty until the host registers actions; stories register `shell/stories-data.ts` samples. |
| `state/theme` | `src/internal/theme.ts`: `theme()` reads `<html data-theme>` through a MutationObserver. The persisted preference and the writer of the attribute belong to the host (Storybook toolbar). |
| `state/settings` | `src/internal/settings.ts`: the same defaults, no persistence; `configureDatum(partial)` updates the reactive `settings` and writes the `data-*` switches and `--dg-*` tokens the app wrote on `<html>`; `resetDatum()`. UI zoom, colour scheme editing (`editorScheme`, `colorOverrides`: not ported, dropped from `Settings`) and Tauri webview zoom are not ported. |
| `state/slots`, `state/panes` | `src/internal/slots.tsx`, `src/internal/panes.ts` (+ `panes.test.ts`), verbatim. The shell no longer uses slots (props instead); `Slot` stays for hosts that want it. |
| `state/layout`, `tabs`, `status`, `ui`, `view` | Props: sizes (`leftSize` ...), `EditorTab[]` + `PaneTree`, `StatusBar` fields, `menuBarOpen`, `open`. MCP view dropped. Constants `GAP`, `MIN_*` live in `Shell.tsx`. |
| `api/tauri`, `api/window` | Window controls are `onMinimize` / `onToggleMaximize` / `onClose` callbacks; `data-tauri-drag-region` removed. `isTauri()` checks are gone. |
| `@tauri-apps/plugin-clipboard-manager` | `navigator.clipboard`, then the `execCommand("copy")` fallback (`ui/clipboard.ts`). |
| `__APP_VERSION__` / `__BUILD_DATE__` / `__APP_LICENSE__` (vite `define`) | `AboutDialog` takes `info: AboutInfo`. The `aboutInfo` test that compared them with package.json was dropped. |
| `api/types` (grid, SQL builder) | `src/types.ts`: `Cell`, `Driver`, `NodeKind`, `ObjectRef`, `ColumnMeta`, `ChangeKind`, `RowChange`, same shapes. |
| `features/table/sql.ts` (+ `features/schema-editor/keywords.ts`) | `src/grid/sql/sql.ts` and `src/grid/sql/keywords.ts`, with their three test files. The app's cycle (grid/copy -> features/table/sql -> grid/format, grid/types) is now internal to `grid/`: `sql/` imports `../format` and `../types` (which import nothing back), `copy.ts` and `DataGrid.tsx` import `./sql/sql`. `keywords.ts` takes `ORACLE_RESERVED` from `editor/keywords`. |
| `api/db` (value viewer files: `choose_value_save_path`, `choose_value_file`, read / write) | `grid/value/files.ts` keeps only the 32 MB cap and the types `SaveValueFile` / `LoadValueFile` (the loader resolves `{ name, size, read }` so the cap is checked before the file is read, as in the app); the host passes them as `ValueEditor` `onSaveFile` / `onLoadFile` (via `DataGrid` `onSaveValueFile` / `onLoadValueFile`). |
| `state/settings.updateSettings` (editor wheel zoom) | `configureDatum({ editorFontSize })`. |
| Component CSS imports (`import "./grid.css"`, `./value/value.css`, `./editor.css`) | Moved to `theme/styles/{grid,value,editor}.css`, imported by `theme/index.css` (consistent with T4a's ui/shell sheets); the editor sheet's `url(../../assets/icons/...)` paths resolve the same from `theme/styles/`. |
| `features/*`, `state/core-actions` in menus | `MAIN_MENU` / `GEAR_MENU` in `stories-data.ts`: same structure, mnemonics and optional items; the import and log-folder entries became plain items. |

## Other changes
- CSS custom properties that `settings.ts` set inline (`--dg-editor-font-size`, `--dg-editor-line-pitch`, `--dg-editor-cell`, `--dg-ds-tint-k`, `--dg-font-ui`) have defaults at the end of `theme/index.css` (the app's default settings).
- `app.css` pins `html`/`body` to `overflow: hidden`; `index.css` re-enables scrolling on Storybook docs pages.
- Tests that read the stylesheets (`?raw`) use `theme/read-css.ts` (fs) because the root vitest config does not process CSS `?raw` imports.
- `tokens.test.ts` checks `appearance`, `ui`, `shell`, `app`, `value`, `editor`, `tint` for hex literals. `grid.css` stays out (as in the app's own test): it defines the grid's `--g-*` palette per theme with literal values.
- Public exports (`src/index.ts`): the grid and editor barrels plus every grid piece, the value helpers and the SQL builder. Renamed to avoid clashes: GridMenu's `MenuItem` -> `GridMenuItem`, the preview's `highlightSql` -> `highlightPreviewSql` (`highlightSql` is the editor's).
- Stories: seeded sample shop schema `storybook/shopData.ts` (customers, products, orders, order_items; PNG images generated in code), `storybook/ResultGrid.tsx` (toolbar + grid + paging pill + pending preview, as the app's TableView composes them), `storybook/GridBox.tsx`. `Datum/Shell/Workbench` now shows the real SqlEditor and DataGrid.

## Open points
- The compact text dialog of `ValueEditor` wraps OK onto a second footer row when Save / Load / Cancel / OK are all shown (original CSS, kept).

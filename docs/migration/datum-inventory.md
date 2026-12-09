# Datum inventory (source: prometeo-datagrip/src/components)

Totals: 40 .tsx, 83 .ts, 10 CSS, 49 tests. Styles are global (no component imports CSS except grid.css, value.css, editor.css): load order fonts, theme/metrics, theme/dark, theme/light, styles/tokens-extra, styles/app, styles/ui, styles/shell, theme/appearance. Icons: src/assets/icons (346 SVG, `_dark` variants, globbed). data-theme + data-compact/... on <html>; body classes dg-modal-open, dg-resizing-col/row, dg-comp-no-types.

## T4a — ui/ (each needs ≥1 story)
- [ ] ActionButton, ToolbarSeparator (state/actions → props: onClick/shortcut/enabled)
- [ ] Button  - [ ] Checkbox  - [ ] ComboBox  - [ ] CopyButton (clipboard: drop Tauri)
- [ ] Dialog  - [ ] Icon (state/theme → read html data-theme)  - [ ] Loading (phaseLog)
- [ ] Menu (openMenu, MenuHost; action registry → item.run/shortcut/enabled only, or a tiny local action registry)
- [ ] Notification (notify, NotificationHost)  - [ ] Osd  - [ ] SpeedSearch  - [ ] Splitter
- [ ] Tabs  - [ ] TextField  - [ ] Tooltip  - [ ] Tree (state/settings → props)
- pure: anchor-redirect, overflow, overflow-fit, phaseLog, speedMatch, treeSelection, menu-util, icons (+ tests)

## T4a — shell/ (app-bound → presentational with props/slots)
- [ ] Shell (layout frame: tool windows left/right/bottom + editor area, slots)
- [ ] MainToolbar (window controls → callbacks)
- [ ] StatusBar  - [ ] ToolWindowPanel  - [ ] EditorArea (tabs + split panes; panes.ts pure, slots.tsx pure)
- [ ] Placeholders (Explorer/Output/Editor placeholders)  - [ ] AboutDialog (aboutInfo.ts + test; logo from src-tauri/icons/logo.svg)
- menus.ts, quick-switch.ts, tabMenu.ts: sample menu data in stories only

## T4b — grid/
- [ ] DataGrid (2917; settings → props; features/table/sql.ts → copy pure SQL builder into library)
- [ ] ColumnSearchBar  - [ ] DateEditor  - [ ] FindBar  - [ ] GridMenu
- [ ] GridToolbar, GridFilterBar, GridPagingPill  - [ ] LocalFilterPopup  - [ ] ManageColumns
- [ ] SidePanel  - [ ] PendingSqlPreview  - [ ] TextView  - [ ] ValueEditor (value/files.ts Tauri → onLoad/onSave props)
- [ ] value/HexView  - [ ] value/ImageView  - [ ] value/JsonTree
- pure + tests: aggregates, columnSearch, copy, dateparts, find, fkLink, format, localFilter, pending, transpose, types, viewport, virtualScroll, gridRegistry, value/{bytes,hexdump,json,magic,size,window,types}

## T4b — editor/
- [ ] SqlEditor (state/actions + state/settings → props; wheelZoom font limits → constants)
- 30 CodeMirror modules + tests (alias, commands, complete, contextMenu (Tauri clipboard → navigator), errors, execute, extras, format, frame, gutter, highlight, inspect, intentions, intentionsPopup, keywordCase, keywords, layers, lexer, navigate, schemaIndex, search, semantic, split, state, stripe, syntax, templates, types, wheelZoom)

## Couplings
api/types (pure, copy needed types) · api/tauri, api/db, api/window (remove) · state/actions (replace) · state/settings (props) · state/theme (read data-theme) · state/slots, state/panes (pure, copy) · state/layout/status/tabs/ui/view (app-bound → props) · features/table/sql (pure-ish, copy) · @tauri-apps/* (remove).

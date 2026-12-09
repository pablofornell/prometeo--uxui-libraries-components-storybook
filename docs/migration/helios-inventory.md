# Helios inventory (source: helios-nautilus-backtester-ui/crates/backtester-ui, Leptos 0.8.22 CSR)

Styling: Tailwind v4 (styles/app.css `@import "tailwindcss"`, tokens via `@theme inline/static` in styles/tokens.css) + hand-written classes in app.css: field-input, modal-backdrop, modal-pop, row-selected, vt-row, search-option, mark-live, skeleton, section-label, toast-in. Themes: `:root, :root[data-theme=dark]` (default) and `:root[data-theme=light]`. Fonts: system stack, none bundled. Logo: repo-root assets/brand/logo-mark.svg.

## Components (each needs ≥1 story)
- [ ] badge.rs: Badge, ColorDot, StatusBadge (+ BadgeTone, status_tone)
- [ ] button.rs: Button, IconButton (Variant)
- [ ] command_palette.rs: CommandPalette (app-bound: AppState/nav → props: commands list, onRun)
- [ ] context_menu.rs: ContextMenuHost, MenuItem, ContextMenu API (6 tests)
- [ ] data_table.rs: DataTable<T>, ColumnDef, memory_fetcher (uses vwindow)
- [ ] dialog.rs: Dialog
- [ ] fields.rs: Field, TextInput, NumberField, TextArea, Checkbox, Segmented (uses numeric)
- [ ] fields/select.rs: Select (+ pure layout/step/typeahead, 9 tests)
- [ ] icons.rs: LogoMark, Icon (IconKind — show all)
- [ ] metric_strip.rs: MetricStrip, MetricLine (Figure; uses fmt)
- [ ] modal.rs + modal_stack.rs: Modal (focus trap), stack (3 tests)
- [ ] mod.rs: Tone enum (2 tests)
- [ ] panel.rs: Panel, PageHeader, EmptyState, ErrorState, ErrorBox
- [ ] param_form.rs: ParamInput, ParamForm (uses params + backtester_core ParamSpec types → port types)
- [ ] progress.rs: ProgressBar
- [ ] resize.rs: observe_size helper
- [ ] search_modal.rs (1622 lines): SearchButton, SearchModal (+ crate::search 2482 lines pure, 40 tests; state storage/shortcuts → local)
- [ ] skeleton.rs: Skeleton, LoadingGroup, SkeletonRows, SkeletonText, SkeletonTable
- [ ] splitter.rs: SplitPane (+ clamp_size, 2 tests; storage → localStorage helper)
- [ ] stat_tile.rs: StatTile
- [ ] tabs.rs: Tabs, TabItem, key_target (3 tests)
- [ ] toast.rs: ToastHost, Countdown (5 tests; app state Toast → library toast store)
- [ ] tooltip.rs: TooltipHost, Tooltip, place (5 tests)
- [ ] virtual_table.rs: VirtualTable, Column, Cell (uses vwindow)

## Charts (each needs ≥1 story) — lightweight-charts v5.2.1 via npm, not window global
- [ ] compare.rs: CompareChart (2 tests)
- [ ] equity.rs (1388): EquityChart + EquitySeries etc. (21 tests)
- [ ] histogram.rs (648, SVG): HistogramChart (11 tests)
- [ ] line.rs (255, SVG): LineChart (5 tests)
- [ ] link.rs: PriceLink, key_move (3 tests)
- [ ] lwc.rs (630): binding layer → thin TS wrapper over the npm package (7 tests)
- [ ] markers.rs: marker selection/json (7 tests)
- [ ] mod.rs: RangeSync
- [ ] price.rs (1356): PriceChart (app API fetch → `fetchWindow` prop + synthetic data source) (11 tests)
- [ ] theme.rs: ChartTheme from CSS vars (needs heat.rs parse_color, 187 lines) (2 tests)
- [ ] timeframe.rs: TimeframeBar, Menu (12 tests)
- [ ] timemap.rs: TimeAxis (14 tests)
- [ ] window.rs: range helpers (15 tests)

## Pure crate modules to port (TS) as needed
fmt (405), fuzzy (125), nav (165, only what CommandPalette needs), vwindow (268), numeric (170), params (343), heat (187), search (2482). Domain types from backtester_core (RunStatus, ParamSpec/ParamKind, RowsPage, EquitySeries rows, BarRow, TradeMarker, Side, PnlHistogram, ChartWindow, Timeframe…) → port as TS types in src/domain.ts.

Port Rust #[test] cases to Vitest for every ported pure module.

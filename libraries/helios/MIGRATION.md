# Helios migration (source: helios-nautilus-backtester-ui @ a1e625b, crate `crates/backtester-ui`, Leptos 0.8.22 CSR)

Task T5a: components + theme + pure modules. Task T5b: charts (`src/charts/**`), `heat.rs` and the chart domain types.

## Components (each has ≥1 story)
- [x] badge.rs: Badge, ColorDot, StatusBadge, BadgeTone, status_tone → `components/Badge.tsx` · `Helios/Primitives/Badge`
- [x] button.rs: Button, IconButton, Variant → `components/Button.tsx` · `Helios/Primitives/Button`
- [x] command_palette.rs: CommandPalette → `components/CommandPalette.tsx` (props `open/onClose/commands/onRun`, `buildCommands(theme, runs)`) · `Helios/Overlays/CommandPalette`
- [x] context_menu.rs: ContextMenuHost, MenuItem, ContextMenu API (6 tests) → `components/ContextMenu.tsx` · `Helios/Overlays/ContextMenu`
- [x] data_table.rs: DataTable<T>, ColumnDef, memory_fetcher → `components/DataTable.tsx` · `Helios/Data/DataTable` (50 000 trades)
- [x] dialog.rs: Dialog → `components/Dialog.tsx` · `Helios/Overlays/Dialog`
- [x] fields.rs: Field, TextInput, NumberField, TextArea, Checkbox, Segmented → `components/Fields.tsx` · `Helios/Forms/{Field,TextInput,NumberField,TextArea,Checkbox,Segmented}`
- [x] fields/select.rs: Select + layout/step/typeahead (9 tests) → `components/Select.tsx` · `Helios/Forms/Select`
- [x] icons.rs: LogoMark, Icon, IconKind (all 33) → `components/Icons.tsx` · `Helios/Primitives/Icon` (Gallery, Logo)
- [x] metric_strip.rs: MetricStrip, MetricLine, Figure → `components/MetricStrip.tsx` · `Helios/Data/MetricStrip`, `Helios/Data/MetricLine`
- [x] modal.rs + modal_stack.rs: Modal (focus trap, focus return), stack (3 tests) → `components/Modal.tsx`, `components/modalStack.ts` · `Helios/Overlays/Modal`
- [x] mod.rs: Tone (2 tests) → `components/tone.ts`
- [x] panel.rs: Panel, PageHeader, EmptyState, ErrorState, ErrorBox → `components/Panel.tsx` · `Helios/Layout/*`
- [x] param_form.rs: ParamInput, ParamForm, ParamState → `components/ParamForm.tsx` (`createParamState`) · `Helios/Forms/ParamForm`
- [x] progress.rs: ProgressBar → `components/ProgressBar.tsx` · `Helios/Primitives/ProgressBar`
- [x] resize.rs: observe_size → `lib/resize.ts` (`observeSize`)
- [x] search_modal.rs: SearchButton, SearchModal → `components/SearchModal.tsx` · `Helios/Overlays/SearchModal`
- [x] skeleton.rs: Skeleton, LoadingGroup, SkeletonRows, SkeletonText, SkeletonTable → `components/Skeleton.tsx` · `Helios/Primitives/Skeleton`
- [x] splitter.rs: SplitPane, clamp_size (2 tests) → `components/SplitPane.tsx` · `Helios/Layout/SplitPane`
- [x] stat_tile.rs: StatTile → `components/StatTile.tsx` · `Helios/Data/StatTile`
- [x] tabs.rs: Tabs, TabItem, key_target (3 tests) → `components/Tabs.tsx` · `Helios/Layout/Tabs`
- [x] toast.rs: ToastHost, Countdown (5 tests) + AppState toasts → `components/Toast.tsx` (store `toast()`) · `Helios/Overlays/Toast`
- [x] tooltip.rs: TooltipHost, Tooltip, place (5 tests) → `components/Tooltip.tsx` · `Helios/Overlays/Tooltip`
- [x] virtual_table.rs: VirtualTable, Column, Cell → `components/VirtualTable.tsx` · `Helios/Data/VirtualTable`

## Pure modules (all Rust `#[test]` cases ported to Vitest: 128 of 128)
- [x] fmt.rs (14) → `lib/fmt.ts` · [x] fuzzy.rs (6) → `lib/fuzzy.ts` · [x] nav.rs (2) → `lib/nav.ts`
- [x] numeric.rs (7) → `lib/numeric.ts` · [x] params.rs (11) → `lib/params.ts` · [x] vwindow.rs (13) → `lib/vwindow.ts`
- [x] search.rs (40) → `lib/search.ts`
- [x] state/storage.rs → `lib/storage.ts` (prefix `helios.` instead of `nbui.`) · [x] state/shortcuts.rs (`command_key`, `is_typing`) → `lib/shortcuts.ts`
- [x] backtester_core domain types → `src/domain.ts` (RunStatus, RunRecord, RunSummary, BacktestConfig, ParamSpec/ParamKind, StrategyInfo/List, RowsPage, ApiError, Theme)
- [x] heat.rs (7) → `lib/heat.ts` (`heat` namespace in the index)

## Charts (T5b; all Rust `#[test]` cases ported to Vitest: 110 of 110, + heat 7)
Lightweight Charts 5.2.1 from npm (ESM import), not the `window.LightweightCharts` global of the app.
- [x] lwc.rs (7) → `charts/lwc.ts`: `Chart`, `Series<K>` (typed wrappers; every subscription is dropped by `remove()`)
- [x] theme.rs (2) → `charts/theme.ts`: `ChartTheme.read()`, `withAlpha`, `percentFormat`, `watchTheme()`
- [x] mod.rs: `RangeSync` → `charts/sync.ts`; the bar math of `backtester_core` (Timeframe, resample, bar_for_fill) → `charts/resample.ts` (24 extra tests)
- [x] link.rs (3) → `charts/link.ts`: `PriceLink`, `keyMove`
- [x] markers.rs (7) → `charts/markers.ts` · [x] timemap.rs (14) → `charts/timemap.ts` (`TimeAxis`) · [x] window.rs (15) → `charts/window.ts`
- [x] timeframe.rs (12) → `charts/timeframe.ts` (`Menu`, immutable) + `charts/TimeframeBar.tsx` · `Helios/Charts/TimeframeBar`
- [x] line.rs (5) → `charts/line.ts` + `LineChart.tsx` (SVG) · `Helios/Charts/LineChart`
- [x] histogram.rs (11) → `charts/histogram.ts` + `HistogramChart.tsx` (SVG + sr-only table) · `Helios/Charts/HistogramChart`
- [x] compare.rs (2) → `charts/compare.ts` + `CompareChart.tsx` · `Helios/Charts/CompareChart`
- [x] equity.rs (21, + 2 readout cases of `pages/run_detail/equity_panel.rs`) → `charts/equity.ts` + `EquityChart.tsx` · `Helios/Charts/EquityChart`
- [x] price.rs (11) → `charts/price.ts` + `PriceChart.tsx` · `Helios/Charts/PriceChart`; RangeSync + PriceLink together · `Helios/Charts/Linked`
- [x] backtester_core chart types → `src/domain.ts` (BarRow, TradeMarker, ChartData, ChartWindowRequest/ChartWindow, EquityPoint, SeriesPoint, DrawdownEpisode, PnlHistogram, MAX_WINDOW_BARS)
- Story data: `storybook/market.ts` builds seeded synthetic markets (200 000 one-minute XAU/USD bars, a momentum backtest with fills, equity, drawdowns, buy and hold, P&L histogram) and a fake service (`fetchData`/`fetchWindow` with latency, abort, a row limit and failures).

| Leptos app | Solid port |
| --- | --- |
| `use_app().theme` effect | `watchTheme()`: a MutationObserver on `<html>` (`data-theme`, `class`) returns a version signal; colors are read from the CSS tokens (`ChartTheme.read()`) |
| `use_api()` `get_chart_data` / `get_chart_window` | props `fetchData(runId, signal)` and `fetchWindow(request, signal)` (D18); a rejection with an `ApiError` shows `code: message` |
| `spawn_local_scoped_with_cancellation` + generation counters | an `AbortController` per request (aborted on a new request and on cleanup) + the same stale-ticket checks |
| `settings.chart_bar_limit` | prop `barLimit` (default 20 000, capped at `MAX_WINDOW_BARS`) |
| `app.chart_timeframes` | module map `chartTimeframes` (exported), keyed by run id, for the session |
| `readout: RwSignal<Option<usize>>` | `onReadout(index)` callback; `readoutTexts(...)` formats it |
| `EquityView` (struct of `RwSignal`s) | `EquityView` class with signal accessors/setters; share one between the charts of a run |
| `RangeSync`, `PriceLink` (`StoredValue` + signals) | classes in `charts/sync.ts`, `charts/link.ts`; `PriceLink` signals use `equals: false` like `RwSignal::set` |
| `Timeframe` enum | `number \| 'week' \| 'month'` (a primitive, so `===` and `Map` keys work) |
| `i64` nanoseconds | JS `number`: whole seconds are exact up to 2116; sub-second parts of far dates round. `sat()` saturates like `saturating_*` |

### Differences to know (charts)
- `PriceChart` failure overlay has `z-[3]`: the canvases of the library carry z-index 1 and 2 and, with the classes of the source alone, paint over the message.
- The first load failure keeps the status chip on "Loading chart data..." next to the error, as in the source.
- `RangeSync` is used only by `PriceChart` (as in the app); the equity chart follows the price chart through `PriceLink`.

## Theme
- [x] `styles/tokens.css` copied unchanged into `src/theme/index.css` (`:root, :root[data-theme="dark"]`, `:root[data-theme="light"]`, `@theme inline`, `@theme static`).
- [x] `styles/app.css`: base layer and the component classes the components use (field-input, section-label, vt-row, row-selected, skeleton, modal-backdrop/pop, toast-in, mark-live, search-option, keyframes, reduced motion).
  Not ported (app screens only): the code editor classes, `.dt` results tables, `.heat` monthly table, and `html, body { height: 100%; overflow: hidden }` (app shell; it would stop the docs pages from scrolling).
- [x] `@import "tailwindcss" source(none); @source "../";` so only `libraries/helios/src` produces utilities.
- [x] Brand logo `assets/brand/logo-mark.svg` → `src/assets/logo-mark.svg` (the `LogoMark` component inlines the same paths).

## Leptos → Solid mapping
| Leptos 0.8 | Solid port |
| --- | --- |
| `RwSignal<T>` prop (two-way) | controlled prop + callback: `value`/`onChange`, `checked`/`onChange`, `active`/`onChange`, `sort`/`onSort`, `open`/`onClose` |
| `Signal<T>` / `MaybeSignal` prop | plain prop, read reactively (`props.x`) |
| `Callback<T>` / `Callback<T, R>` | function prop |
| `Children` / `ChildrenFn` / `ViewFn` | `children` / `JSX.Element` props (`actions`, `footer`, `first`, `second`) |
| `style:x=` | `style={{ x: ... }}` |
| `prop:value=` | `value=` (Solid sets it as a DOM property) |
| `<Show>` with setup + `on_cleanup` | inner component (`ModalWindow`) or IIFE with `onCleanup` inside `<Show>` |
| `window_event_listener` | `window.addEventListener` + `onCleanup` |
| `thread_local!` stacks / `StoredValue` | module variables or signals (`modalStack`, tooltip `current`, toast store, context menu store) |
| `NodeRef` | `ref` |
| enums | string-literal unions (`'primary'`, `'chevron-down'`, `'completed'`); serde enums keep their snake_case JSON names |
| builder structs (`MenuItem`, `Column`, `Cell`, `NumberRule`) | small classes / constructor objects with the same names |
| `use_app()` toasts | `toast(kind, text, link?)`, `toastOk`, `toastError`, `dismissToast` + `<ToastHost onLink>` |
| `use_app()` palette state, router navigation | `CommandPalette` props; `PaletteAction` passed to `onRun` |
| `use_app().search_open`, `register_search` | `SearchModal open/onClose`; `SearchButton onClick shortcut` (Ctrl/Cmd+K and `/`) |
| `use_context_menu()` + route-change close | module handle `contextMenu`; the host app closes it on navigation |
| `leptos_router::A` | plain `<a href>` (+ `onLink` hook on `ToastHost`) |
| transport `RowsPage` fetch | `PageFetcher<T> = (offset, limit) => Promise<RowsPage<T>>`; `memoryFetcher(rows, delayMs)` |
| `chrono::DateTime<Utc>` | `Timestamp` = ms since epoch, formatted in UTC by `fmt` |

## Differences to know
- `search.Filters` is immutable (helpers return a new value) to fit a signal; same results as Rust.
- JSON numbers: `1.0` and `1` are the same in JS, so a float default shows as `1` (Rust showed `1.0`).
- `SearchModal` shows its retry buttons only when `onRetry` is given.

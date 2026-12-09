// Public entry of Helios: a SolidJS port of the Leptos 0.8 design system of Nautilus Backtester UI.
// Theme: import './theme/index.css' (Tailwind v4 + tokens). Storybook loads it automatically.

// Domain types (port of backtester-core)
export * from './domain';

// Pure modules
export * as fmt from './lib/fmt';
export * as fuzzy from './lib/fuzzy';
export * as numeric from './lib/numeric';
export * as params from './lib/params';
export * as vwindow from './lib/vwindow';
export * as search from './lib/search';
export * as nav from './lib/nav';
export * as storage from './lib/storage';
export { commandKey, isTyping } from './lib/shortcuts';
export { observeSize } from './lib/resize';
export { nextId } from './lib/ids';
export { NumberRule } from './lib/numeric';
export { SortKey } from './lib/vwindow';
export * as heat from './lib/heat';

// Components
export * from './components/tone';
export * from './components/Icons';
export * from './components/Button';
export * from './components/Badge';
export * from './components/Skeleton';
export * from './components/ProgressBar';
export * from './components/Panel';
export * from './components/StatTile';
export * from './components/MetricStrip';
export * from './components/Fields';
export { Select, typeahead, layout as selectLayout, step as selectStep, type SelectProps, type SelectLayout } from './components/Select';
export * as modalStack from './components/modalStack';
export * from './components/Modal';
export * from './components/Dialog';
export * from './components/Tabs';
export * from './components/SplitPane';
export * from './components/Toast';
export { Tooltip, TooltipHost, TIP_ID, place as placeTooltip, type TooltipProps, type Rect, type Placement } from './components/Tooltip';
export * from './components/ContextMenu';
export * from './components/CommandPalette';
export * from './components/VirtualTable';
export * from './components/DataTable';
export * from './components/ParamForm';
export * from './components/SearchModal';

// Charts (lightweight-charts 5.2.1 via npm, plus two SVG charts)
export { Chart, Series, minBarSpacing, defaultRange, DEFAULT_MIN_BAR_SPACING, type SeriesKind } from './charts/lwc';
export { ChartTheme, withAlpha, percentFormat, cssVar, cssRgb, watchTheme, RIGHT_OFFSET, PRICE_SCALE_WIDTH } from './charts/theme';
export { RangeSync } from './charts/sync';
export { PriceLink, keyMove, type KeyMove } from './charts/link';
export { TimeAxis } from './charts/timemap';
export * as timeframes from './charts/resample';
export type { Timeframe, TimeframeOption, Unavailable } from './charts/resample';
export * as chartMarkers from './charts/markers';
export * as chartWindow from './charts/window';
export { Menu as TimeframeMenu, rowsFor, type Plan as TimeframePlan } from './charts/timeframe';
export { TimeframeBar, type TimeframeBarProps } from './charts/TimeframeBar';
export * as lineChart from './charts/line';
export { LineChart, type LineChartProps } from './charts/LineChart';
export * as histogram from './charts/histogram';
export type { Bins, Mark as HistogramMark } from './charts/histogram';
export { HistogramChart, type HistogramChartProps } from './charts/HistogramChart';
export { PALETTE_VARS, seriesVar, tagVar, curvePoints, type Curve } from './charts/compare';
export { CompareChart, type CompareChartProps } from './charts/CompareChart';
export * as equity from './charts/equity';
export { EquityView, EquitySeries, readoutTexts, type Unit as EquityUnit } from './charts/equity';
export { EquityChart, type EquityChartProps } from './charts/EquityChart';
export * as priceChart from './charts/price';
export { PriceChart, chartTimeframes, type PriceChartProps } from './charts/PriceChart';

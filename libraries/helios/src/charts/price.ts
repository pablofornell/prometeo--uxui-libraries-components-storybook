/**
 * Pure part of the price chart: candles, volume bars, the loaded data of a run and what the chart
 * draws for a timeframe. Port of the pure part of `charts/price.rs` (the component is in `PriceChart.tsx`).
 */
import * as fmt from '../lib/fmt';
import { NANOS_PER_SECOND, type BarRow, type TradeMarker } from '../domain';
import * as markers from './markers';
import type { MarkerPoint } from './markers';
import { divEuclid, trimIncomplete, type Timeframe } from './resample';
import type { ChartTheme } from './theme';
import { rowsFor, type Menu } from './timeframe';
import { endNs, type Edges } from './window';

/** One candle for the library. Time in seconds. */
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

/** One volume bar for the library, with its color. */
export interface VolumePoint {
  time: number;
  value: number;
  color: string;
}

/** Converts bars to candles. The function drops bars with a repeated second. */
export function candles(bars: readonly BarRow[]): Candle[] {
  const out: Candle[] = [];
  for (const bar of bars) {
    const time = divEuclid(bar.ts_ns, NANOS_PER_SECOND);
    if (out.length > 0 && out[out.length - 1].time >= time) continue;
    out.push({ time, open: bar.open, high: bar.high, low: bar.low, close: bar.close });
  }
  return out;
}

/** One volume bar before it gets its color. `up` is `true` when the bar closed at or above its open. */
export interface VolumeBar {
  time: number;
  value: number;
  up: boolean;
}

/** Extracts the volume bars. The function drops bars with a repeated second. */
export function volumes(bars: readonly BarRow[]): VolumeBar[] {
  let last = -Infinity;
  const out: VolumeBar[] = [];
  for (const bar of bars) {
    const time = divEuclid(bar.ts_ns, NANOS_PER_SECOND);
    if (time <= last) continue;
    last = time;
    out.push({ time, value: bar.volume, up: bar.close >= bar.open });
  }
  return out;
}

/** Colors the volume bars with the colors of the active theme. */
export const volumePoints = (bars: readonly VolumeBar[], theme: Pick<ChartTheme, 'upVol' | 'downVol'>): VolumePoint[] =>
  bars.map((bar) => ({ time: bar.time, value: bar.value, color: bar.up ? theme.upVol : theme.downVol }));

/** Returns the status line: the number of candles and fills. */
export const statusText = (candleCount: number, fills: number): string => `${fmt.count(candleCount)} candles, ${fmt.count(fills)} fills`;

/** A window of the run that the chart read from the catalog: the bars and whether the run has bars before and after it. */
export interface Window {
  rows: BarRow[];
  edges: Edges;
}

/** The data of one run as the service sent it. The chart builds its candles from it. */
export class Loaded {
  /** Timeframe of the stored rows. The chart draws them as they are for this timeframe. */
  readonly source: Timeframe | undefined;
  /** Timeframe of the backtest. The chart draws the bars of a window as they are for this timeframe. */
  readonly backtest: Timeframe | undefined;
  /** Length of one bar of the run in nanoseconds. */
  readonly barNs: number;
  /** The window that the chart read from the catalog, if any. */
  window: Window | undefined = undefined;
  /** `true` when the chart draws the window and not the stored rows. */
  useWindow = false;

  /** Creates the data of a run. The chart shows the stored rows first. */
  constructor(
    /** Stored rows. */
    readonly bars: BarRow[],
    /** One marker for each fill. */
    public markers: TradeMarker[],
    menu: Menu,
  ) {
    this.source = menu.source();
    this.backtest = menu.backtest();
    this.barNs = menu.backtestNs ?? 1;
  }

  /**
   * Drops the window after a failed or empty read. The chart draws the stored rows again.
   * Returns `true` when the chart drew the window before, so that it must draw again.
   */
  fallBack(): boolean {
    const wasWindow = this.useWindow;
    this.window = undefined;
    this.useWindow = false;
    return wasWindow;
  }

  /** Returns the window when the chart draws it. */
  activeWindow(): Window | undefined {
    return this.useWindow ? this.window : undefined;
  }
}

/** Everything that the chart draws for one timeframe. */
export interface Built {
  candles: Candle[];
  volumeBars: VolumeBar[];
  points: MarkerPoint[];
}

/**
 * Builds the candles, the volume bars and the marker points of a timeframe. The bars come from the
 * window when the chart draws it, else from the stored rows. A fill after the end of a window has no marker.
 */
export function build(data: Loaded, timeframe: Timeframe | undefined): Built {
  const window = data.activeWindow();
  let bars: readonly BarRow[];
  let source: Timeframe | undefined;
  let end: number | undefined;
  if (window) {
    // A candle of a higher timeframe must not hold partial data because of the window edge.
    bars =
      timeframe !== undefined && timeframe !== data.backtest
        ? trimIncomplete(window.rows, data.barNs, timeframe, window.edges.more_before, window.edges.more_after)
        : window.rows;
    source = data.backtest;
    // A fill after the last drawn bar has no marker, because the window does not show its bar.
    end = endNs(bars, data.barNs);
  } else {
    bars = data.bars;
    source = data.source;
    end = undefined;
  }
  const rows = rowsFor(bars, source, timeframe);
  return {
    candles: candles(rows),
    volumeBars: rows.some((b) => b.volume > 0) ? volumes(rows) : [],
    points: markers.toPoints(data.markers, rows, end),
  };
}

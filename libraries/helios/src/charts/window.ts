/**
 * Pure logic of the window mode of the price chart. Port of `charts/window.rs`.
 *
 * When the sidecar merged the stored bars, the chart shows the bars of the backtest from the
 * catalog, a window at a time. A window holds at most `limit` bars. These functions choose the time
 * range of a window and tell whether more bars exist before and after it. All times are open times
 * in nanoseconds.
 */
import * as fmt from '../lib/fmt';
import { MAX_WINDOW_BARS, type ApiError, type BarRow, type ChartWindow, type TradeMarker } from '../domain';
import { sat } from './resample';

/** A time range in nanoseconds. Both ends are inclusive. */
export interface Range {
  from_ns: number;
  to_ns: number;
}

/** Returns the length of a window in time: the bar limit times the bar length. */
export const spanNs = (limit: number, barNs: number): number => sat(Math.max(limit, 1) * Math.max(barNs, 1));

/**
 * Returns the range of `span` that starts at `fromNs` and lies inside `[firstNs, lastNs]`.
 * The range moves, but it keeps its length. A run shorter than the span gives the whole run.
 */
export function fitRange(fromNs: number, span: number, firstNs: number, lastNs: number): Range {
  if (span >= sat(lastNs - firstNs)) return { from_ns: firstNs, to_ns: Math.max(lastNs, firstNs) };
  const from = Math.min(Math.max(fromNs, firstNs), lastNs - span);
  return { from_ns: from, to_ns: from + span };
}

/** Returns the range of a window around a time. The range stays inside the run. */
export const around = (centerNs: number, span: number, firstNs: number, lastNs: number): Range =>
  fitRange(sat(centerNs - Math.trunc(span / 2)), span, firstNs, lastNs);

/** Returns the first window of a merged run: around the last fill, or at the first bars of a run without fills. */
export function initialRange(markers: readonly TradeMarker[], span: number, firstNs: number, lastNs: number): Range {
  if (markers.length === 0) return fitRange(firstNs, span, firstNs, lastNs);
  let lastFill = markers[0].ts_ns;
  for (const m of markers) lastFill = Math.max(lastFill, m.ts_ns);
  return around(lastFill, span, firstNs, lastNs);
}

/**
 * Returns the next window when the user moves it. The new window overlaps half of the old one.
 * `rows` are the bars of the old window. `undefined` for an empty window.
 */
export function moved(rows: readonly BarRow[], barNs: number, span: number, earlier: boolean, firstNs: number, lastNs: number): Range | undefined {
  const middle = rows[rows.length >> 1]?.ts_ns;
  if (middle === undefined) return undefined;
  // Earlier: the old middle bar becomes the last bar of the new window.
  const from = earlier ? sat(sat(middle + barNs) - span) : middle;
  return fitRange(from, span, firstNs, lastNs);
}

/** Tells whether the run has bars before and after a window. */
export interface Edges {
  more_before: boolean;
  more_after: boolean;
}

/**
 * Compares a window with the stored rows of the run. `storedFirstNs` / `storedLastNs` are the times of
 * the first and the last stored row, `rowNs` the length of a stored row, `truncated` comes from the read.
 */
export function edges(rows: readonly BarRow[], storedFirstNs: number, storedLastNs: number, rowNs: number, truncated: boolean): Edges {
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!first || !last) return { more_before: false, more_after: false };
  return {
    // The first stored row holds the bars up to one row length after its start.
    more_before: first.ts_ns >= sat(storedFirstNs + rowNs),
    more_after: truncated || last.ts_ns < storedLastNs,
  };
}

/** Returns the end of a window: the close time of its last bar. Fills after it are not in the window. */
export function endNs(rows: readonly BarRow[], barNs: number): number | undefined {
  const last = rows[rows.length - 1];
  return last ? sat(last.ts_ns + barNs) : undefined;
}

/** Returns `true` when a time lies inside a window: from the first bar to the close of the last bar. */
export function contains(rows: readonly BarRow[], barNs: number, timeNs: number): boolean {
  const first = rows[0];
  const last = rows[rows.length - 1];
  return !!first && !!last && timeNs >= first.ts_ns && timeNs <= sat(last.ts_ns + barNs);
}

/**
 * Tells whether the window that the chart holds serves a new timeframe: it does when the user has no
 * view yet, or when the centre of the view lies inside the window.
 */
export const reusable = (rows: readonly BarRow[], barNs: number, centreNs: number | undefined): boolean =>
  rows.length > 0 && (centreNs === undefined || contains(rows, barNs, centreNs));

/** What the price chart does when the user asks for a time: move the view, or read a window with this range. */
export type Jump = { kind: 'here' } | { kind: 'read'; range: Range };

/**
 * Decides how the chart shows a time. `window` holds the bars of the window that the chart draws, or
 * `undefined` when it draws the stored rows (they cover the whole run). A time outside the run counts
 * as the nearest end.
 */
export function jump(window: readonly BarRow[] | undefined, barNs: number, span: number, timeNs: number, firstNs: number, lastNs: number): Jump {
  if (!window) return { kind: 'here' };
  const time = Math.min(Math.max(timeNs, firstNs), Math.max(lastNs, firstNs));
  return contains(window, barNs, time) ? { kind: 'here' } : { kind: 'read', range: around(time, span, firstNs, lastNs) };
}

/** The bar limit when the settings are not loaded yet. */
const DEFAULT_LIMIT = 20_000;

/** Returns the number of bars of a window: the bar limit of the settings, at most `MAX_WINDOW_BARS`. */
export const limit = (setting: number | null | undefined): number => (setting == null ? DEFAULT_LIMIT : Math.min(setting, MAX_WINDOW_BARS));

/** The result of a window read: the window, or the error of the service. */
export type WindowResult = { ok: ChartWindow } | { err: ApiError };

/** What a window read gave: bars to draw, a gap (not a failure: the chart keeps its view), or a failure with its message. */
export type Outcome = { kind: 'bars'; read: ChartWindow } | { kind: 'gap' } | { kind: 'failed'; message: string };

/** Sorts the result of a window read. */
export function outcome(result: WindowResult): Outcome {
  if ('err' in result) return { kind: 'failed', message: result.err.message };
  return result.ok.bars.length === 0 ? { kind: 'gap' } : { kind: 'bars', read: result.ok };
}

/** Returns the text of the window chip, for example `Shows 20,000 of 360,000 bars`. `total` is 0 when unknown. */
export const status = (shown: number, total: number): string =>
  total === 0 ? `Shows ${fmt.count(shown)} bars` : `Shows ${fmt.count(shown)} of ${fmt.count(total)} bars`;

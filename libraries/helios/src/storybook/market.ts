/**
 * Seeded synthetic market data for the chart stories: a GBM-like XAUUSD minute series with an
 * intraday volatility cycle and weekend gaps, a simple momentum strategy with entry and exit fills,
 * its equity curve with drawdowns, the buy and hold benchmark, and fake `fetchData` / `fetchWindow`
 * functions that serve the series like the backtester service. No `Math.random`: every render is the same.
 */
import {
  NANOS_PER_SECOND,
  type BarRow,
  type ChartData,
  type ChartWindow,
  type ChartWindowRequest,
  type DrawdownEpisode,
  type EquityPoint,
  type PnlHistogram,
  type SeriesPoint,
  type TradeMarker,
} from '../domain';
import { MINUTE_NS, partitionPoint, resample } from '../charts/resample';
import type { Curve } from '../charts/compare';
import { prng } from './data';

/** A standard normal sampler on top of a seeded uniform one (Box-Muller). */
function gaussian(rand: () => number): () => number {
  let spare: number | undefined;
  return () => {
    if (spare !== undefined) {
      const s = spare;
      spare = undefined;
      return s;
    }
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
}

const DAY_MS = 86_400_000;
/** UTC weekday (0 = Sunday) and fractional hour of a time, without a `Date` (the series has 200 000 bars). */
function clock(ms: number): [number, number] {
  const day = Math.floor(ms / DAY_MS);
  return [(day + 4) % 7, (ms - day * DAY_MS) / 3_600_000];
}

/** `true` when gold trades at this UTC minute: Sunday 22:00 to Friday 21:00, with a daily break 21:00-22:00. */
function goldOpen(ms: number): boolean {
  const [day, h] = clock(ms);
  const hour = Math.floor(h);
  if (day === 6) return false;
  if (day === 5 && hour >= 21) return false;
  if (day === 0 && hour < 22) return false;
  return hour !== 21;
}

/** Relative intraday volatility: quiet in Asia, busy at the London and New York opens. */
function intraday(ms: number): number {
  const h = clock(ms)[1];
  const bump = (centre: number, width: number) => Math.exp(-((h - centre) ** 2) / (2 * width * width));
  return 0.55 + 0.9 * bump(8, 1.2) + 1.3 * bump(13.75, 1.4) + 0.5 * bump(15.5, 1);
}

export interface MinuteSeriesOptions {
  /** Number of one-minute bars. */
  bars: number;
  seed?: number;
  /** First price. */
  price?: number;
  /** First minute, ms since the epoch (UTC). */
  startMs?: number;
  /** Price decimals (gold: 2). */
  digits?: number;
}

/** A GBM-like one-minute OHLCV series that only has bars when the market is open. */
export function minuteSeries(options: MinuteSeriesOptions): BarRow[] {
  const rand = prng(options.seed ?? 2384);
  const normal = gaussian(rand);
  const scale = 10 ** (options.digits ?? 2);
  const round = (x: number) => Math.round(x * scale) / scale;
  const out: BarRow[] = new Array(options.bars);
  let ms = options.startMs ?? Date.UTC(2025, 2, 2, 22, 0);
  let close = options.price ?? 2384.5;
  // Slow regimes of drift and volatility, so that the chart has trends, ranges and spikes.
  let drift = 0;
  let vol = 0.00028;
  for (let i = 0; i < options.bars; ) {
    if (!goldOpen(ms)) {
      ms += 60_000;
      continue;
    }
    if (i % 720 === 0) {
      drift = (rand() - 0.47) * 0.00006;
      vol = 0.0002 + rand() * 0.00022;
    }
    const sigma = vol * intraday(ms) * (rand() < 0.002 ? 4 : 1);
    const open = close;
    const ret = drift + sigma * normal();
    close = round(open * Math.exp(ret));
    const wick = () => Math.abs(normal()) * sigma * open * 0.6;
    const high = round(Math.max(open, close) + wick());
    const low = round(Math.min(open, close) - wick());
    const volume = Math.round((40 + rand() * 160) * intraday(ms) * (1 + Math.abs(ret) / vol));
    out[i++] = { ts_ns: ms * 1_000_000, open, high, low, close, volume, count: null, bucket_ns: null };
    ms += 60_000;
  }
  return out;
}

/** One closed position of the synthetic strategy. */
export interface Position {
  side: 'buy' | 'sell';
  entryNs: number;
  exitNs: number;
  entry: number;
  exit: number;
  quantity: number;
  pnl: number;
}

/** A backtest run on a minute series: fills, positions, equity rows, drawdowns, benchmark, PnL histogram. */
export interface Backtest {
  bars: BarRow[];
  markers: TradeMarker[];
  positions: Position[];
  equity: EquityPoint[];
  /** The worst drawdowns, the deepest first (at most 5, like `DrawdownStats.worst`). */
  worst: DrawdownEpisode[];
  bench: SeriesPoint[];
  histogram: PnlHistogram;
  currency: string;
}

export interface BacktestOptions {
  seed?: number;
  /** Ounces per trade. */
  quantity?: number;
  /** Mean bars between two trades, above `gap`. */
  spacing?: number;
  /** Least bars between two trades. */
  gap?: number;
  startingBalance?: number;
  /** Bars per equity row (the sidecar downsamples the curve). */
  equityEvery?: number;
  /** Least and most bars that a position stays open. */
  hold?: [number, number];
  /** Bars of the momentum look-back (no trade before it). */
  lookback?: number;
}

/** Runs a small momentum strategy on the bars: it follows the move of the last 4 hours and holds 30 minutes to 10 hours. */
export function backtest(bars: BarRow[], options: BacktestOptions = {}): Backtest {
  const rand = prng(options.seed ?? 77);
  const quantity = options.quantity ?? 60;
  const spacing = options.spacing ?? 260;
  const startBalance = options.startingBalance ?? 100_000;
  const every = options.equityEvery ?? 60;
  const [holdMin, holdMax] = options.hold ?? [30, 600];
  const lookback = options.lookback ?? 240;
  const gap = options.gap ?? 30;
  const markers: TradeMarker[] = [];
  const positions: Position[] = [];
  const equity: EquityPoint[] = [];
  const bench: SeriesPoint[] = [];
  let balance = startBalance;
  let open: { side: 'buy' | 'sell'; index: number; price: number; until: number } | undefined;
  let next = lookback + Math.floor(rand() * spacing);
  let peak = startBalance;
  let groupLow = 0;
  let orders = 0;
  const firstClose = bars[0]?.close ?? 1;
  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];
    // A fill lands inside the bar, a few seconds after its open.
    const fillNs = bar.ts_ns + Math.floor(5 + rand() * 50) * NANOS_PER_SECOND;
    if (open && i >= open.until) {
      const exit = bar.open;
      const sign = open.side === 'buy' ? 1 : -1;
      const pnl = sign * (exit - open.price) * quantity - 0.35 * quantity * 0.1;
      balance += pnl;
      markers.push({ ts_ns: fillNs, side: open.side === 'buy' ? 'sell' : 'buy', price: exit, quantity, order_id: `O-${++orders}` });
      positions.push({ side: open.side, entryNs: bars[open.index].ts_ns, exitNs: bar.ts_ns, entry: open.price, exit, quantity, pnl });
      open = undefined;
      next = i + gap + Math.floor(rand() * spacing * 2);
    }
    if (!open && i >= next && i >= lookback) {
      const momentum = bar.open - bars[i - lookback].close;
      const follow = rand() < 0.58;
      const side: 'buy' | 'sell' = (momentum >= 0) === follow ? 'buy' : 'sell';
      open = { side, index: i, price: bar.open, until: i + holdMin + Math.floor(rand() * (holdMax - holdMin)) };
      markers.push({ ts_ns: fillNs, side, price: bar.open, quantity, order_id: `O-${++orders}` });
    }
    const unrealized = open ? (open.side === 'buy' ? 1 : -1) * (bar.close - open.price) * quantity : 0;
    const value = balance + unrealized;
    peak = Math.max(peak, value);
    const dd = value / peak - 1;
    groupLow = Math.min(groupLow, dd);
    if (i % every === every - 1 || i === bars.length - 1) {
      const ts = bar.ts_ns + MINUTE_NS;
      equity.push({ ts_ns: ts, balance, equity: value, drawdown: dd, group_min_drawdown: groupLow < dd ? groupLow : null });
      bench.push({ ts_ns: ts, value: bar.close / firstClose - 1 });
      groupLow = 0;
    }
  }
  return {
    bars,
    markers,
    positions,
    equity,
    worst: worstDrawdowns(equity, 5),
    bench,
    histogram: pnlHistogram(positions.map((p) => p.pnl), 30),
    currency: 'USD',
  };
}

/** The drawdown episodes of an equity curve, the deepest first. */
export function worstDrawdowns(rows: readonly EquityPoint[], count: number): DrawdownEpisode[] {
  const episodes: DrawdownEpisode[] = [];
  let peakIndex = 0;
  let current: { start: number; trough: number; depth: number } | undefined;
  rows.forEach((row, i) => {
    const depth = Math.min(row.drawdown, row.group_min_drawdown ?? 0);
    if (row.drawdown >= 0) {
      if (current) {
        episodes.push({ start_ns: rows[current.start].ts_ns, trough_ns: rows[current.trough].ts_ns, recovery_ns: row.ts_ns, depth: current.depth, duration_ns: row.ts_ns - rows[current.start].ts_ns });
        current = undefined;
      }
      peakIndex = i;
    } else if (!current) {
      current = { start: peakIndex, trough: i, depth };
    } else if (depth < current.depth) {
      current.trough = i;
      current.depth = depth;
    }
  });
  if (current) {
    const last = rows[rows.length - 1];
    episodes.push({ start_ns: rows[current.start].ts_ns, trough_ns: rows[current.trough].ts_ns, recovery_ns: null, depth: current.depth, duration_ns: last.ts_ns - rows[current.start].ts_ns });
  }
  return episodes.sort((a, b) => a.depth - b.depth).slice(0, count);
}

/** A histogram between the 1st and the 99th percentile, with overflow counts. */
export function pnlHistogram(values: readonly number[], bins: number): PnlHistogram {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))] ?? 0;
  const low = at(0.01);
  const high = at(0.99);
  const width = (high - low) / bins || 1;
  const counts = new Array<number>(bins).fill(0);
  let below = 0;
  let above = 0;
  for (const v of values) {
    if (v < low) below++;
    else if (v > high) above++;
    else counts[Math.min(bins - 1, Math.floor((v - low) / width))]++;
  }
  return { low, high, bin_width: width, below, counts, above };
}

/** Rows of a merged run: the sidecar merged the minute bars into `rowMinutes` buckets on the UTC grid. */
export function mergedRows(bars: readonly BarRow[], rowMinutes: number): BarRow[] {
  return resample(bars, rowMinutes * MINUTE_NS).map((row) => ({ ...row, count: rowMinutes, bucket_ns: rowMinutes * MINUTE_NS }));
}

const delay = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('aborted', 'AbortError'));
    });
  });

export interface FakeService {
  /** `get_chart_data` of the run. */
  fetchData: (runId: string, signal: AbortSignal) => Promise<ChartData>;
  /** `get_chart_window`: the catalog bars of a time range, at most `limit`. */
  fetchWindow: (request: ChartWindowRequest, signal: AbortSignal) => Promise<ChartWindow>;
  /** Number of window reads so far (the stories show it). */
  reads: () => number;
}

export interface FakeServiceOptions {
  /** The bars of the backtest (the catalog). */
  catalog: BarRow[];
  markers: TradeMarker[];
  /** Length of one bar of the backtest in minutes (1 for the minute series). */
  barMinutes?: number;
  /** Store the rows merged into buckets of this many minutes. Without it the run stores the catalog bars. */
  rowMinutes?: number;
  /** Bars per window read (the chart bar limit of the settings). */
  limit?: number;
  /** Latency of a call in ms. */
  latency?: number;
  /** Make the window read fail with this error. */
  windowError?: { code: string; message: string };
  /** Make the data read fail with this error. */
  dataError?: { code: string; message: string };
}

/** A fake backtester service over a catalog series, for the `fetchData` / `fetchWindow` props of `PriceChart`. */
export function fakeService(options: FakeServiceOptions): FakeService {
  const barNs = (options.barMinutes ?? 1) * MINUTE_NS;
  const limit = options.limit ?? 20_000;
  const latency = options.latency ?? 180;
  const rows = options.rowMinutes ? mergedRows(options.catalog, options.rowMinutes) : options.catalog;
  let reads = 0;
  return {
    reads: () => reads,
    async fetchData(_runId, signal) {
      await delay(latency, signal);
      if (options.dataError) throw options.dataError;
      return {
        bars: rows,
        markers: options.markers,
        bar_ns: barNs,
        merge: options.rowMinutes ?? 1,
        row_ns: options.rowMinutes ? options.rowMinutes * MINUTE_NS : barNs,
        on_grid: !!options.rowMinutes,
        bars_total: options.catalog.length,
      };
    },
    async fetchWindow(request, signal) {
      reads++;
      await delay(latency, signal);
      if (options.windowError) throw options.windowError;
      const from = request.from_at * 1_000_000;
      const to = request.to_at * 1_000_000;
      const start = partitionPoint(options.catalog, (b) => b.ts_ns < from);
      const end = partitionPoint(options.catalog, (b) => b.ts_ns <= to);
      const bars = options.catalog.slice(start, Math.min(end, start + limit));
      return { bars, truncated: end - start > limit };
    },
  };
}

/** Daily equity curves of several runs over three years, for the comparison chart. */
export function runCurves(count: number, seed = 11): Curve[] {
  const names = ['EMA cross 12/26', 'Bollinger revert', 'Donchian 55', 'RSI 2 pullback', 'MACD trend', 'Keltner breakout', 'VWAP fade', 'Turtle 20/10'];
  const rand = prng(seed);
  const normal = gaussian(rand);
  const start = Date.UTC(2022, 0, 3) / 1000;
  return Array.from({ length: count }, (_, k) => {
    const drift = 0.0001 + (rand() - 0.35) * 0.0009;
    const vol = 0.004 + rand() * 0.012;
    const balance = [50_000, 100_000, 250_000][k % 3];
    let value = balance;
    const points: [number, number][] = [];
    for (let day = 0; day < 3 * 365; day++) {
      const t = start + day * 86_400;
      const weekday = new Date(t * 1000).getUTCDay();
      if (weekday === 0 || weekday === 6) continue;
      value *= Math.exp(drift + vol * normal());
      points.push([t, Math.round(value * 100) / 100]);
    }
    return { label: names[k % names.length], points };
  });
}

/** A rolling six-month Sharpe ratio, one point a month from 2016 to 2025. */
export function rollingSharpe(seed = 5): [number, number][] {
  const rand = prng(seed);
  const normal = gaussian(rand);
  const out: [number, number][] = [];
  let level = 0.8;
  for (let m = 0; m < 10 * 12; m++) {
    level = 0.85 * level + 0.15 * 0.9 + 0.45 * normal();
    out.push([Date.UTC(2016, m, 1) / 1000, Math.round(level * 100) / 100]);
  }
  return out;
}

/** Seconds of a bar time. */
export const secsOf = (bar: BarRow) => Math.floor(bar.ts_ns / NANOS_PER_SECOND);

let gold: Backtest | undefined;
/** The XAUUSD backtest of the stories: 200 000 one-minute bars from 2025-03-02 and the momentum strategy. Built once. */
export function goldRun(): Backtest {
  gold ??= backtest(minuteSeries({ bars: 200_000, seed: 2384, price: 2384.5 }));
  return gold;
}

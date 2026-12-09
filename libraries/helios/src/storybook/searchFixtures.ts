/**
 * Synthetic data for the stories of the search modal. A seeded generator makes the data the
 * same on every load, and `FIXTURE_NOW` is the fixed "now" of the stories.
 */
import type { ParamSpec, RunRecord, RunStatus, RunSummary, StrategyInfo, StrategyList, Timestamp } from '../domain';

/** The fixed current time of the stories: 2026-12-09 12:00 UTC. */
export const FIXTURE_NOW: Timestamp = Date.UTC(2026, 11, 9, 12);

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

/** Seeded generator (mulberry32). Returns numbers in `[0, 1)`. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;

const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

/** Picks an item by weight. */
function weighted<T>(rng: Rng, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let x = rng() * total;
  for (const [item, weight] of items) {
    x -= weight;
    if (x < 0) return item;
  }
  return items[items.length - 1][0];
}

const between = (rng: Rng, min: number, max: number): number => min + rng() * (max - min);
const round = (value: number, decimals: number): number => Number(value.toFixed(decimals));

// ---- strategies ----

const param = (
  name: string,
  kind: ParamSpec['kind'],
  def: ParamSpec['default'],
  autoFilled = false,
  description: string | null = null,
): ParamSpec => ({ name, kind, default: def, required: false, description, auto_filled: autoFilled });

/** The auto-filled parameters that every strategy config class has. */
const common = (): ParamSpec[] => [
  param('instrument_id', 'instrument_id', null, true),
  param('bar_type', 'bar_type', null, true),
];

interface StrategyDef {
  id: string;
  /** Class name. */
  name: string;
  /** Words in the name of a run. */
  title: string;
  module: string;
  source: 'builtin' | 'folder';
  file: string | null;
  description: string | null;
  params: () => ParamSpec[];
}

const DEFS: readonly StrategyDef[] = [
  {
    id: 'helios.strategies.ema_cross:EMACross',
    name: 'EMACross',
    title: 'EMA cross',
    module: 'helios.strategies.ema_cross',
    source: 'builtin',
    file: null,
    description: 'Buys when the fast EMA crosses above the slow EMA and sells on the opposite cross.',
    params: () => [...common(), param('fast_period', 'int', 10), param('slow_period', 'int', 30), param('trade_size', 'decimal', '1.0')],
  },
  {
    id: 'helios.strategies.rsi_mean_revert:RSIMeanRevert',
    name: 'RSIMeanRevert',
    title: 'RSI revert',
    module: 'helios.strategies.rsi_mean_revert',
    source: 'builtin',
    file: null,
    description: 'Fades RSI extremes: long under the lower band, short over the upper band.',
    params: () => [...common(), param('rsi_period', 'int', 14), param('lower', 'float', 30), param('upper', 'float', 70)],
  },
  {
    id: 'helios.strategies.bollinger_breakout:BollingerBreakout',
    name: 'BollingerBreakout',
    title: 'Bollinger breakout',
    module: 'helios.strategies.bollinger_breakout',
    source: 'builtin',
    file: null,
    description: 'Enters when the close leaves the Bollinger bands.',
    params: () => [...common(), param('period', 'int', 20), param('std_dev', 'float', 2.0)],
  },
  {
    id: 'helios.strategies.macd_trend:MACDTrend',
    name: 'MACDTrend',
    title: 'MACD trend',
    module: 'helios.strategies.macd_trend',
    source: 'builtin',
    file: null,
    description: 'Follows the sign of the MACD histogram.',
    params: () => [...common(), param('fast', 'int', 12), param('slow', 'int', 26), param('signal', 'int', 9)],
  },
  {
    id: 'helios.strategies.donchian:DonchianChannel',
    name: 'DonchianChannel',
    title: 'Donchian channel',
    module: 'helios.strategies.donchian',
    source: 'builtin',
    file: null,
    description: 'Turtle-style breakout of the highest high and the lowest low.',
    params: () => [...common(), param('lookback', 'int', 55)],
  },
  {
    id: 'helios.strategies.vwap_reversion:VWAPReversion',
    name: 'VWAPReversion',
    title: 'VWAP reversion',
    module: 'helios.strategies.vwap_reversion',
    source: 'builtin',
    file: null,
    description: 'Trades the return to the session VWAP.',
    params: () => [...common(), param('threshold', 'float', 0.002)],
  },
  {
    id: 'helios.strategies.grid:GridTrader',
    name: 'GridTrader',
    title: 'Grid trader',
    module: 'helios.strategies.grid',
    source: 'builtin',
    file: null,
    description: 'Places a grid of limit orders around the last price.',
    params: () => [...common(), param('levels', 'int', 8), param('spacing', 'float', 0.001), param('hedge', 'bool', false)],
  },
  {
    id: 'my_strategies.breakout_atr:ATRBreakout',
    name: 'ATRBreakout',
    title: 'ATR breakout',
    module: 'my_strategies.breakout_atr',
    source: 'folder',
    file: '/home/trader/strategies/breakout_atr.py',
    description: 'Breakout with an ATR stop.',
    params: () => [...common(), param('atr_period', 'int', 14), param('atr_mult', 'float', 2.5)],
  },
  {
    id: 'my_strategies.momentum:MomentumRank',
    name: 'MomentumRank',
    title: 'Momentum rank',
    module: 'my_strategies.momentum',
    source: 'folder',
    file: '/home/trader/strategies/momentum.py',
    description: 'Ranks the instruments by 12-bar momentum.',
    params: () => [...common(), param('lookback', 'int', 12), param('top_n', 'int', 3)],
  },
  {
    id: 'my_strategies.pairs:PairsSpread',
    name: 'PairsSpread',
    title: 'Pairs spread',
    module: 'my_strategies.pairs',
    source: 'folder',
    file: 'C:\\Users\\trader\\strategies\\pairs.py',
    description: 'Mean reversion of the spread of two correlated instruments.',
    params: () => [...common(), param('zscore_entry', 'float', 2.0), param('zscore_exit', 'float', 0.5), param('hedge_ratio', 'decimal', '1.0')],
  },
  {
    id: 'my_strategies.scalper:TickScalper',
    name: 'TickScalper',
    title: 'Tick scalper',
    module: 'my_strategies.scalper',
    source: 'folder',
    file: '/home/trader/strategies/scalper.py',
    description: null,
    params: () => [...common(), param('ticks', 'int', 3)],
  },
  {
    id: 'my_strategies.experimental.stoch:StochasticCross',
    name: 'StochasticCross',
    title: 'Stochastic cross',
    module: 'my_strategies.experimental.stoch',
    source: 'folder',
    file: '/home/trader/strategies/experimental/stoch.py',
    description: 'Stochastic %K/%D cross with a trend filter.',
    params: () => [...common(), param('k_period', 'int', 14), param('d_period', 'int', 3), param('trend_filter', 'json', null)],
  },
  {
    id: 'my_strategies.fresh_idea:FreshIdea',
    name: 'FreshIdea',
    title: 'Fresh idea',
    module: 'my_strategies.fresh_idea',
    source: 'folder',
    file: '/home/trader/strategies/fresh_idea.py',
    description: 'A new strategy without any run yet.',
    params: () => [...common(), param('window', 'int', 5)],
  },
];

/** The strategy ids that the runs use. The last strategies of `DEFS` have no runs. */
const RUN_STRATEGY_COUNT = DEFS.length - 1;

/** The strategies that the sidecar found: built-in classes, a user folder, and two files that fail to load. */
export function fixtureStrategies(): StrategyList {
  const strategies: StrategyInfo[] = DEFS.map((d) => ({
    id: d.id,
    name: d.name,
    module: d.module,
    source: d.source,
    file: d.file,
    description: d.description,
    params: d.params(),
  }));
  return {
    strategies,
    issues: [
      {
        module: 'my_strategies.ml_signal',
        message: "ModuleNotFoundError: No module named 'sklearn'\nTraceback (most recent call last):\n  File \"ml_signal.py\", line 3, in <module>",
      },
      {
        module: 'my_strategies.broken_syntax',
        message: 'SyntaxError: invalid syntax (broken_syntax.py, line 21)',
      },
    ],
  };
}

// ---- runs ----

interface InstrumentDef {
  id: string;
  /** Name of the instrument in the name of a run. */
  short: string;
  currency: string;
}

const INSTRUMENTS: readonly InstrumentDef[] = [
  { id: 'EURUSD.SIM', short: 'EURUSD', currency: 'USD' },
  { id: 'XAUUSD.SIM', short: 'XAUUSD', currency: 'USD' },
  { id: 'GBPUSD.SIM', short: 'GBPUSD', currency: 'USD' },
  { id: 'USDJPY.SIM', short: 'USDJPY', currency: 'JPY' },
  { id: 'BTCUSDT.BINANCE', short: 'BTCUSDT', currency: 'USDT' },
  { id: 'ETHUSDT.BINANCE', short: 'ETHUSDT', currency: 'USDT' },
];

const TIMEFRAMES: readonly (readonly [string | null, number])[] = [
  ['1m', 4],
  ['5m', 3],
  ['15m', 2],
  ['1h', 2],
  [null, 1],
];

const STATUSES: readonly (readonly [RunStatus, number])[] = [
  ['completed', 62],
  ['failed', 12],
  ['cancelled', 8],
  ['running', 7],
  ['queued', 5],
  ['starting', 3],
  ['cancelling', 3],
];

const ERRORS: readonly string[] = [
  'Strategy raised ValueError: fast_period must be lower than slow_period',
  'No bars for the selected range',
  'Sidecar exited with code 137 (out of memory)',
  'Order rejected: insufficient margin',
];

/** The bar type text of a timeframe, for example `1m` -> `1-MINUTE`. */
function barSpec(timeframe: string | null): string {
  if (timeframe === null) return '1-TICK-LAST-EXTERNAL';
  const n = timeframe.slice(0, -1);
  const unit = { m: 'MINUTE', h: 'HOUR' }[timeframe.slice(-1)] ?? 'MINUTE';
  return `${n}-${unit}-LAST-EXTERNAL`;
}

function makeSummary(rng: Rng, currency: string): RunSummary {
  const start = 100_000;
  const ret = round((rng() - 0.38) * 0.7, 4);
  const winRate = round(between(rng, 0.3, 0.72), 3);
  return {
    currency,
    starting_balance: start,
    ending_balance: round(start * (1 + ret), 2),
    total_pnl: round(start * ret, 2),
    total_return: ret,
    max_drawdown: round(-between(rng, 0.01, 0.34), 4),
    sharpe_ratio: rng() < 0.08 ? null : round(between(rng, -1.2, 3.1), 2),
    sortino_ratio: rng() < 0.1 ? null : round(between(rng, -1.5, 4.2), 2),
    profit_factor: rng() < 0.06 ? null : round(between(rng, 0.5, 2.8), 2),
    win_rate: winRate,
    expectancy: round(between(rng, -25, 60), 2),
    total_orders: Math.floor(between(rng, 40, 1800)),
    total_fills: Math.floor(between(rng, 40, 1800)),
    total_positions: Math.floor(between(rng, 20, 900)),
    bars_processed: Math.floor(between(rng, 50_000, 900_000)),
    unrealized_pnl: 0,
    annualization_days: 252,
    stats_version: 1,
    stats: {},
  };
}

/**
 * A history of runs, newest first. The runs belong to the built-in and folder strategies of
 * `fixtureStrategies` (not to the last one), and their dates spread over the 60 days before
 * `FIXTURE_NOW`.
 */
export function fixtureRuns(count = 400, seed = 20261209): RunRecord[] {
  const rng = mulberry32(seed);
  const runs: RunRecord[] = [];
  for (let i = 0; i < count; i++) {
    const def = DEFS[Math.floor(rng() * RUN_STRATEGY_COUNT)];
    const instrument = pick(rng, INSTRUMENTS);
    const timeframe = weighted(rng, TIMEFRAMES);
    const status = weighted(rng, STATUSES);
    // More runs in the last days than in the old ones.
    const age = Math.pow(rng(), 1.6) * 60 * DAY_MS;
    const createdAt = Math.floor(FIXTURE_NOW - age - rng() * 60 * MINUTE_MS) - (i % 7);
    const sweep = rng() < 0.3;
    const name = [
      def.title,
      instrument.short,
      timeframe ?? 'tick',
      ...(sweep ? [`#${Math.floor(rng() * 90) + 1}`] : []),
    ].join(' ');
    const rangeDays = Math.floor(between(rng, 20, 400));
    const endAt = Date.UTC(2026, 9, 1) - Math.floor(rng() * 60) * DAY_MS;
    const startAt = endAt - rangeDays * DAY_MS;
    const finished = status === 'completed' || status === 'failed' || status === 'cancelled';
    const started = status === 'queued' ? null : createdAt + Math.floor(rng() * 20_000);
    const hex = Math.floor(rng() * 0xffffffff).toString(16).padStart(8, '0');
    runs.push({
      id: `run-${(i + 1).toString(36).padStart(3, '0')}${hex}`,
      name,
      status,
      config: {
        venue: { name: instrument.id.split('.')[1] },
        instrument_id: instrument.id,
        bar_type: `${instrument.id}-${barSpec(timeframe)}`,
        start_at: startAt,
        end_at: endAt,
        strategy: { id: def.id, params: {} },
        annualization_days: 252,
      },
      categories: { strategy: def.id, instrument: instrument.id, timeframe },
      created_at: createdAt,
      started_at: started,
      finished_at: finished && started !== null ? started + Math.floor(between(rng, 5, 600)) * 1000 : null,
      error: status === 'failed' ? { code: 'run_failed', message: pick(rng, ERRORS) } : null,
      summary: status === 'completed' ? makeSummary(rng, instrument.currency) : null,
      sweep_id: sweep ? `sweep-${Math.floor(rng() * 12)}` : null,
      progress: status === 'completed' ? 1 : status === 'queued' ? 0 : round(rng(), 2),
    });
  }
  return runs.sort((a, b) => b.created_at - a.created_at);
}

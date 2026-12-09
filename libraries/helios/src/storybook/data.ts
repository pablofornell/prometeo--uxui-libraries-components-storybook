/** Seeded synthetic trading data for the stories (no Math.random: every render is the same). */

/** A small fast seeded PRNG (mulberry32). Returns numbers in [0, 1). */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fixed "now" of the stories: 2026-12-09 12:00 UTC. */
export const NOW = Date.UTC(2026, 11, 9, 12);

export const SYMBOLS = [
  { symbol: 'EURUSD', venue: 'SIM', price: 1.0842, digits: 5 },
  { symbol: 'GBPUSD', venue: 'SIM', price: 1.2671, digits: 5 },
  { symbol: 'USDJPY', venue: 'SIM', price: 151.32, digits: 3 },
  { symbol: 'XAUUSD', venue: 'SIM', price: 2384.5, digits: 2 },
  { symbol: 'BTCUSDT', venue: 'BINANCE', price: 67250, digits: 2 },
  { symbol: 'ETHUSDT', venue: 'BINANCE', price: 3480, digits: 2 },
] as const;

/** One closed trade of a backtest. */
export interface Trade {
  id: number;
  instrument: string;
  side: 'BUY' | 'SELL';
  qty: number;
  entry: number;
  exit: number;
  /** Profit and loss in USD. */
  pnl: number;
  /** Return of the trade as a ratio. */
  ret: number;
  openedAt: number;
  durationSecs: number;
  digits: number;
}

/** `count` synthetic trades, one every few minutes from 2025-01-02. */
export function syntheticTrades(count: number, seed = 7): Trade[] {
  const rand = prng(seed);
  const trades: Trade[] = new Array(count);
  let t = Date.UTC(2025, 0, 2, 7);
  for (let i = 0; i < count; i++) {
    const s = SYMBOLS[Math.floor(rand() * SYMBOLS.length)];
    const side = rand() < 0.5 ? 'BUY' : 'SELL';
    const drift = (rand() - 0.47) * 0.012;
    const entry = s.price * (1 + (rand() - 0.5) * 0.08);
    const exit = entry * (1 + drift);
    // Lot sizes: crypto in coins, gold in ounces, FX in units of the base currency.
    const qty =
      s.venue === 'BINANCE'
        ? Math.round(rand() * 40) / 10 + 0.1
        : s.symbol === 'XAUUSD'
          ? Math.round(1 + rand() * 49)
          : Math.round(1 + rand() * 9) * 10_000;
    const ret = side === 'BUY' ? drift : -drift;
    const pnl = ret * entry * qty * (s.symbol === 'USDJPY' ? 1 / 151 : 1);
    t += Math.floor(60_000 + rand() * 900_000);
    trades[i] = {
      id: i + 1,
      instrument: `${s.symbol}.${s.venue}`,
      side,
      qty,
      entry,
      exit,
      pnl,
      ret,
      openedAt: t,
      durationSecs: Math.floor(30 + rand() * 36_000),
      digits: s.digits,
    };
  }
  return trades;
}

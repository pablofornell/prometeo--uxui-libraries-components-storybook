// Port of the `#[cfg(test)]` cases of `charts/price.rs`.
import { describe, expect, it } from 'vitest';
import { NANOS_PER_SECOND, type BarRow, type TradeMarker } from '../domain';
import { build, Loaded, statusText, volumes, type Built } from './price';
import { Menu } from './timeframe';

const bar = (tsS: number, open: number, close: number, volume: number): BarRow => ({
  ts_ns: tsS * NANOS_PER_SECOND,
  open,
  high: Math.max(open, close),
  low: Math.min(open, close),
  close,
  volume,
  count: null,
  bucket_ns: null,
});

const marker = (tsS: number): TradeMarker => ({ ts_ns: tsS * NANOS_PER_SECOND, side: 'buy', price: 1, quantity: 1, order_id: 'a' });

const MINUTE = 60 * NANOS_PER_SECOND;

/** Six one-minute bars: 10:00 to 10:05 (seconds from the day start). */
function loaded(): Loaded {
  const bars = Array.from({ length: 6 }, (_, i) => bar(36_000 + i * 60, 1 + i, 1.5 + i, 1));
  // A fill at the close of the bar 10:02 and a fill before the first bar.
  return new Loaded(bars, [marker(36_180), marker(35_000)], new Menu(MINUTE, 1, MINUTE, false));
}

/** Stored rows of 2 minutes, backtest of 1 minute. The window holds the bars 10:02 to 10:05. */
function merged(): Loaded {
  const rows = Array.from({ length: 3 }, (_, i) => ({ ...bar(36_000 + i * 120, 1, 2, 2), count: 2, bucket_ns: 2 * MINUTE }));
  const data = new Loaded(rows, [marker(35_000), marker(36_180), marker(36_300), marker(36_500)], new Menu(MINUTE, 2, 2 * MINUTE, true));
  data.window = {
    rows: [2, 3, 4, 5].map((i) => bar(36_000 + i * 60, 1 + i, 1.5 + i, 1)),
    edges: { more_before: true, more_after: true },
  };
  return data;
}

/** A window of one-minute bars from one minute to another, with the stated neighbours. */
function windowOf(fromMin: number, toMin: number, before: boolean, after: boolean): Loaded {
  const data = merged();
  const rows: BarRow[] = [];
  for (let m = fromMin; m <= toMin; m++) {
    const price = m % 1_000;
    rows.push({ ...bar(m * 60, price, price + 0.5, 1), high: price + 1, low: price - 1 });
  }
  data.window = { rows, edges: { more_before: before, more_after: after } };
  data.useWindow = true;
  data.markers = [];
  return data;
}

const times = (b: Built) => b.candles.map((c) => c.time);
const FIVE = 300 * NANOS_PER_SECOND;

describe('price chart', () => {
  it('status counts candles and fills', () => {
    expect(statusText(100, 4)).toBe('100 candles, 4 fills');
    expect(statusText(0, 0)).toBe('0 candles, 0 fills');
    expect(statusText(20_000, 1_200)).toBe('20,000 candles, 1,200 fills');
  });

  it('a merged run draws the stored rows until the window is on', () => {
    const data = merged();
    expect(data.source).not.toBe(data.backtest);
    const built = build(data, data.source);
    expect(times(built)).toEqual([36_000, 36_120, 36_240]);
    expect(built.points.length).toBe(3);
  });

  it('a failed read gives back the stored rows and never an empty chart', () => {
    const data = merged();
    data.useWindow = true;
    expect(build(data, data.backtest).candles.length).toBe(4);
    expect(data.fallBack()).toBe(true);
    const built = build(data, data.source);
    expect(built.candles.length).toBe(3);
    expect(data.window).toBeUndefined();
    const opening = merged();
    expect(opening.fallBack()).toBe(false);
    expect(build(opening, opening.source).candles.length).toBe(3);
  });

  it('the window draws the bars of the backtest and only its fills', () => {
    const data = merged();
    data.useWindow = true;
    const built = build(data, data.backtest);
    expect(times(built)).toEqual([36_120, 36_180, 36_240, 36_300]);
    const secs = built.points.map((p) => p.secs);
    expect(secs).toEqual([36_120, 36_240]);
    expect(secs.every((t) => times(built).includes(t))).toBe(true);
  });

  it('a candle never holds partial data because of the window edge', () => {
    const built = build(windowOf(607, 624, true, true), FIVE);
    expect(times(built)).toEqual([36_600, 36_900, 37_200]);
    expect(built.volumeBars[0].value).toBe(5);
    expect(built.candles[0].low).toBe(609);
    expect(built.candles[0].high).toBe(615);
    const other = build(windowOf(612, 631, true, true), FIVE);
    const same = (b: Built) => {
      const c = b.candles.find((c) => c.time === 36_900);
      return c && [c.open, c.high, c.low, c.close];
    };
    expect(same(built)).toEqual(same(other));
    expect(same(built)).toBeDefined();
  });

  it('a window at the edge of the run keeps its partial bucket', () => {
    expect(times(build(windowOf(607, 624, false, false), FIVE))).toEqual([36_300, 36_600, 36_900, 37_200]);
  });

  it('a fill in a dropped bucket has no marker', () => {
    const data = windowOf(607, 634, true, true);
    data.window!.rows.length = 26;
    data.markers = [marker(609 * 60 + 30), marker(615 * 60 + 30), marker(633 * 60 + 30)];
    const built = build(data, FIVE);
    expect(times(built)).toEqual([36_600, 36_900, 37_200, 37_500]);
    expect(built.points.map((p) => p.secs)).toEqual([36_900]);
  });

  it('the window resamples to a timeframe between the bars and the rows', () => {
    const data = merged();
    data.useWindow = true;
    const built = build(data, 240 * NANOS_PER_SECOND);
    expect(times(built)).toEqual([36_000, 36_240]);
    const secs = built.points.map((p) => p.secs);
    expect(secs).toEqual([36_000, 36_240]);
    expect(secs.every((t) => times(built).includes(t))).toBe(true);
  });

  it('the source timeframe draws the stored bars', () => {
    const data = loaded();
    const built = build(data, data.source);
    expect(built.candles.length).toBe(6);
    expect(built.volumeBars.length).toBe(6);
    expect(built.points.length).toBe(1);
    expect(built.points[0].secs).toBe(36_120);
  });

  it('a higher timeframe resamples bars and markers together', () => {
    const built = build(loaded(), FIVE);
    expect(times(built)).toEqual([36_000, 36_300]);
    expect(built.candles[0].open).toBe(1);
    expect(built.candles[0].close).toBe(5.5);
    expect(built.points.length).toBe(1);
    expect(built.points[0].secs).toBe(36_000);
    expect(times(built)).toContain(built.points[0].secs);
  });

  it('volume bars keep direction and drop repeated seconds', () => {
    const out = volumes([bar(10, 1, 2, 5), bar(10, 1, 0.5, 6), bar(20, 2, 1, 7)]);
    expect(out.length).toBe(2);
    expect(out[0]).toEqual({ time: 10, value: 5, up: true });
    expect(out[1].up).toBe(false);
  });
});

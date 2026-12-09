// Port of the `#[cfg(test)]` cases of `charts/window.rs`.
import { describe, expect, it } from 'vitest';
import { MAX_WINDOW_BARS, NANOS_PER_SECOND, type BarRow, type TradeMarker } from '../domain';
import { I64_MAX } from './resample';
import { around, contains, edges, endNs, fitRange, initialRange, jump, limit, moved, outcome, reusable, spanNs, status } from './window';

const MIN = 60 * NANOS_PER_SECOND;

const rows = (firstMinute: number, count: number): BarRow[] =>
  Array.from({ length: count }, (_, i) => ({ ts_ns: (firstMinute + i) * MIN, open: 1, high: 1, low: 1, close: 1, volume: 0, count: null, bucket_ns: null }));

const fill = (minute: number): TradeMarker => ({ ts_ns: minute * MIN, side: 'buy', price: 1, quantity: 1, order_id: 'a' });

describe('window', () => {
  it('a window has the length of the limit in bars', () => {
    expect(spanNs(20_000, MIN)).toBe(20_000 * MIN);
    expect(spanNs(0, MIN)).toBe(MIN);
    expect(spanNs(0xffff_ffff, I64_MAX)).toBe(I64_MAX);
  });

  it('a range keeps its length and stays in the run', () => {
    const [first, last] = [1_000 * MIN, 9_000 * MIN];
    const span = 2_000 * MIN;
    expect(fitRange(500 * MIN, span, first, last)).toEqual({ from_ns: first, to_ns: first + span });
    expect(fitRange(8_500 * MIN, span, first, last)).toEqual({ from_ns: last - span, to_ns: last });
    expect(fitRange(4_000 * MIN, span, first, last)).toEqual({ from_ns: 4_000 * MIN, to_ns: 6_000 * MIN });
    expect(fitRange(0, 20_000 * MIN, first, last)).toEqual({ from_ns: first, to_ns: last });
  });

  it('a window around a time is centered unless the run ends', () => {
    const [first, last] = [0, 10_000 * MIN];
    const span = 1_000 * MIN;
    expect(around(5_000 * MIN, span, first, last)).toEqual({ from_ns: 4_500 * MIN, to_ns: 5_500 * MIN });
    expect(around(9_900 * MIN, span, first, last)).toEqual({ from_ns: 9_000 * MIN, to_ns: 10_000 * MIN });
  });

  it('the first window is around the last fill or at the start', () => {
    const [first, last] = [0, 10_000 * MIN];
    const span = 1_000 * MIN;
    expect(initialRange([fill(100), fill(9_950), fill(500)], span, first, last)).toEqual({ from_ns: 9_000 * MIN, to_ns: 10_000 * MIN });
    expect(initialRange([fill(5_000)], span, first, last).from_ns).toBe(4_500 * MIN);
    expect(initialRange([], span, first, last)).toEqual({ from_ns: 0, to_ns: span });
  });

  it('moving a window overlaps half of it', () => {
    const [first, last] = [0, 10_000 * MIN];
    const span = 1_000 * MIN;
    const win = rows(3_000, 1_000);
    expect(moved(win, MIN, span, false, first, last)).toEqual({ from_ns: 3_500 * MIN, to_ns: 4_500 * MIN });
    const earlier = moved(win, MIN, span, true, first, last)!;
    expect(earlier.to_ns).toBe(3_501 * MIN);
    expect(earlier.to_ns - earlier.from_ns).toBe(span);
    expect(moved(rows(0, 1_000), MIN, span, true, first, last)!.from_ns).toBe(first);
    expect(moved(rows(9_000, 1_000), MIN, span, false, first, last)!.to_ns).toBe(last);
    expect(moved([], MIN, span, false, first, last)).toBeUndefined();
  });

  it('edges follow the stored rows', () => {
    const [first, last, row] = [0, 9_990 * MIN, 15 * MIN];
    expect(edges(rows(0, 100), first, last, row, true)).toEqual({ more_before: false, more_after: true });
    expect(edges(rows(14, 100), first, last, row, true).more_before).toBe(false);
    expect(edges(rows(15, 100), first, last, row, true).more_before).toBe(true);
    expect(edges(rows(9_900, 100), first, last, row, false)).toEqual({ more_before: true, more_after: false });
    expect(edges([], first, last, row, false)).toEqual({ more_before: false, more_after: false });
  });

  it('the end of a window is the close of its last bar', () => {
    expect(endNs(rows(10, 5), MIN)).toBe(15 * MIN);
    expect(endNs([], MIN)).toBeUndefined();
  });

  it('a window contains the times from its first bar to its last close', () => {
    const win = rows(100, 50);
    expect(contains(win, MIN, 100 * MIN)).toBe(true);
    expect(contains(win, MIN, 125 * MIN)).toBe(true);
    expect(contains(win, MIN, 150 * MIN)).toBe(true);
    expect(contains(win, MIN, 99 * MIN)).toBe(false);
    expect(contains(win, MIN, 151 * MIN)).toBe(false);
    expect(contains([], MIN, 0)).toBe(false);
  });

  it('a window that misses the view is not reused', () => {
    const win = rows(1_000, 100);
    expect(reusable(win, MIN, undefined)).toBe(true);
    expect(reusable(win, MIN, 1_050 * MIN)).toBe(true);
    expect(reusable(win, MIN, 50 * MIN)).toBe(false);
    expect(reusable(win, MIN, 9_000 * MIN)).toBe(false);
    expect(reusable([], MIN, undefined)).toBe(false);
  });

  it('a window has at most the largest window whatever the setting', () => {
    expect(limit(undefined)).toBe(20_000);
    expect(limit(30_000)).toBe(30_000);
    expect(limit(200_000)).toBe(MAX_WINDOW_BARS);
    expect(limit(100)).toBe(100);
    expect(spanNs(limit(200_000), MIN)).toBe(MAX_WINDOW_BARS * MIN);
  });

  it('an empty range is a gap and only an error is a failure', () => {
    expect(outcome({ ok: { bars: [], truncated: false } })).toEqual({ kind: 'gap' });
    const full = outcome({ ok: { bars: rows(0, 3), truncated: true } });
    expect(full.kind === 'bars' && full.read.bars.length === 3).toBe(true);
    expect(outcome({ err: { code: 'catalog_not_found', message: 'No catalog.' } })).toEqual({ kind: 'failed', message: 'No catalog.' });
  });

  it('a time inside the window moves the view and reads nothing', () => {
    const bars = rows(1_000, 100);
    const [first, last] = [0, 100_000 * MIN];
    const span = 100 * MIN;
    expect(jump(bars, MIN, span, 1_050 * MIN, first, last)).toEqual({ kind: 'here' });
    expect(jump(undefined, MIN, span, 90_000 * MIN, first, last)).toEqual({ kind: 'here' });
  });

  it('a time outside the window reads a window around the time', () => {
    const bars = rows(1_000, 100);
    const [first, last] = [0, 100_000 * MIN];
    const span = 100 * MIN;
    const target = 60_000 * MIN;
    const result = jump(bars, MIN, span, target, first, last);
    if (result.kind !== 'read') throw new Error('the window does not hold this time');
    expect(result.range.from_ns <= target && target <= result.range.to_ns).toBe(true);
    expect(result.range.to_ns - result.range.from_ns).toBe(span);
    expect(result.range.from_ns).toBe(target - span / 2);
  });

  it('a time beyond the run reads the nearest end', () => {
    const bars = rows(1_000, 100);
    const [first, last] = [0, 100_000 * MIN];
    const span = 100 * MIN;
    expect(jump(bars, MIN, span, 200_000 * MIN, first, last)).toEqual({ kind: 'read', range: { from_ns: last - span, to_ns: last } });
    expect(jump(bars, MIN, span, -5 * MIN, first, last)).toEqual({ kind: 'read', range: { from_ns: first, to_ns: first + span } });
  });

  it('the chip tells how much of the run it shows', () => {
    expect(status(20_000, 360_000)).toBe('Shows 20,000 of 360,000 bars');
    expect(status(500, 0)).toBe('Shows 500 bars');
  });
});

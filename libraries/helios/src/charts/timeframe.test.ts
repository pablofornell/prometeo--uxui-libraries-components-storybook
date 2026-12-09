// Port of the `#[cfg(test)]` cases of `charts/timeframe.rs`.
import { describe, expect, it } from 'vitest';
import { NANOS_PER_SECOND, type BarRow } from '../domain';
import { label, type Timeframe, type TimeframeOption } from './resample';
import { Menu, rowsFor } from './timeframe';

const MINUTE = 60 * NANOS_PER_SECOND;

const option = (menu: Menu, l: string): TimeframeOption => {
  const o = menu.options.find((o) => label(o.timeframe) === l);
  if (!o) throw new Error(`no option ${l}`);
  return o;
};
const lab = (tf: Timeframe | undefined) => (tf === undefined ? undefined : label(tf));

describe('timeframe menu', () => {
  it('a plain run opens with its own timeframe', () => {
    const menu = new Menu(15 * MINUTE, 1, 15 * MINUTE, false);
    expect(lab(menu.source())).toBe('15m');
    expect(menu.backtest()).toBe(menu.source());
    expect(menu.merged()).toBe(false);
    expect(lab(menu.defaultTimeframe())).toBe('15m');
    expect(menu.accepts(60 * MINUTE)).toBe(true);
    expect(menu.accepts(5 * MINUTE)).toBe(false);
    expect(menu.mergeNote(20_000)).toBeUndefined();
    expect(menu.reason(option(menu, '5m'))).toContain('lower timeframe');
    const hour = option(menu, '1h');
    expect(menu.reason(hour)).toBeUndefined();
    expect(menu.tooltip(hour)).toBe('Show 1h bars.');
    expect(menu.tooltip(option(menu, '15m'))).toContain('timeframe of the backtest');
  });

  it('a response of an older host has no row length', () => {
    const menu = new Menu(MINUTE, 18, undefined, false);
    expect(menu.rowNs).toBe(18 * MINUTE);
    expect(lab(menu.source())).toBe('18m');
    expect(menu.merged()).toBe(true);
    expect(new Menu(undefined, 1, undefined, false).rowNs).toBeUndefined();
  });

  it('a merged run opens with the timeframe of the backtest', () => {
    const menu = new Menu(MINUTE, 30, 30 * MINUTE, true);
    expect(lab(menu.source())).toBe('30m');
    expect(lab(menu.backtest())).toBe('1m');
    expect(lab(menu.defaultTimeframe())).toBe('1m');
    const backtest = option(menu, '1m');
    expect(menu.needsWindow(backtest.timeframe)).toBe(true);
    expect(menu.accepts(backtest.timeframe)).toBe(true);
    expect(menu.reason(backtest)).toBeUndefined();
    expect(menu.tooltip(backtest)).toContain('reads the bars from the catalog');
    expect(menu.needsWindow(option(menu, '1D').timeframe)).toBe(false);
    expect(menu.accepts(option(menu, '1D').timeframe)).toBe(true);
    const [short, long] = menu.mergeNote(20_000)!;
    expect(short).toBe('Stored bars: 30m');
    expect(long).toContain('UTC time grid');
    expect(long).toContain('The limit is now 20000.');
    expect(long).toContain('reads the 1m bars from the catalog');
  });

  it('a count merge keeps its warning', () => {
    const menu = new Menu(MINUTE, 27, 27 * MINUTE, false);
    const [short, long] = menu.mergeNote(undefined)!;
    expect(short).toBe('Stored bars: 27m');
    expect(long).toContain('merged 27 bars of 1m into one candle');
    expect(long).toContain('correct only to the size of one merged candle');
    expect(menu.needsWindow(option(menu, '4h').timeframe)).toBe(true);
  });

  it('a failed read turns the window timeframes off and keeps the others', () => {
    const menu = new Menu(MINUTE, 30, 30 * MINUTE, true).withWindowError('No catalog at /data/catalog.');
    const backtest = option(menu, '1m');
    expect(menu.accepts(backtest.timeframe)).toBe(false);
    const reason = menu.reason(backtest)!;
    expect(reason).toContain('No catalog at /data/catalog.');
    expect(reason).toContain('shows the stored bars');
    expect(lab(menu.defaultTimeframe())).toBe('30m');
    expect(menu.accepts(option(menu, '30m').timeframe)).toBe(true);
    expect(menu.accepts(option(menu, '1D').timeframe)).toBe(true);
    const plain = new Menu(5 * MINUTE, 6, 30 * MINUTE, true);
    expect(plain.reason(option(plain, '1m'))).toContain('lower timeframe');
  });

  it('a timeframe that the data cannot supply has no plan and no button', () => {
    const menu = new Menu(MINUTE, 30, 30 * MINUTE, true);
    const hour = 60 * MINUTE;
    const one = MINUTE;
    expect(menu.plan(one)).toBe('window');
    expect(menu.plan(hour)).toBe('stored');
    const failed = menu.withWindowError('No catalog.');
    expect(failed.plan(one)).toBeUndefined();
    expect(failed.plan(5 * MINUTE)).toBeUndefined();
    expect(failed.plan(hour)).toBe('stored');
    expect(failed.plan(30 * MINUTE)).toBe('stored');
    const plain = new Menu(5 * MINUTE, 6, 30 * MINUTE, true);
    expect(plain.plan(one)).toBeUndefined();
  });

  it('old rows of 18 minutes give no inexact hour after a failed read', () => {
    const menu = new Menu(MINUTE, 18, 18 * MINUTE, false);
    const hour = 60 * MINUTE;
    expect(menu.plan(hour)).toBe('window');
    const failed = menu.withWindowError('No catalog.');
    expect(failed.plan(hour)).toBeUndefined();
    expect(failed.plan(1_440 * MINUTE)).toBe('stored');
  });

  it('retry gives the window timeframes back', () => {
    const failed = new Menu(MINUTE, 30, 30 * MINUTE, true).withWindowError('A temporary error.');
    expect(failed.plan(MINUTE)).toBeUndefined();
    const again = failed.clearWindowError();
    expect(again.windowError).toBeUndefined();
    expect(again.plan(MINUTE)).toBe('window');
    expect(lab(again.defaultTimeframe())).toBe('1m');
  });

  it('the merge note tells the largest window', () => {
    const menu = new Menu(MINUTE, 30, 30 * MINUTE, true);
    let [, long] = menu.mergeNote(200_000)!;
    expect(long).toContain('A window holds at most 50000 bars.');
    expect(long).toContain('The limit is now 200000.');
    [, long] = menu.mergeNote(30_000)!;
    expect(long).toContain('A window holds at most 30000 bars.');
  });

  it('bars without time length disable the control', () => {
    const menu = new Menu(undefined, 1, undefined, false);
    expect(menu.source()).toBeUndefined();
    expect(menu.defaultTimeframe()).toBeUndefined();
    expect(menu.options.every((o) => menu.reason(o) !== undefined)).toBe(true);
    expect(menu.accepts('week')).toBe(false);
    expect(menu.reason(menu.options[0])).toContain('no fixed time length');
  });

  it('the empty space uses the length of the timeframe', () => {
    const menu = new Menu(MINUTE, 1, MINUTE, false);
    expect(menu.stepSecs(undefined)).toBe(60);
    expect(menu.stepSecs(60 * MINUTE)).toBe(3_600);
    expect(menu.stepSecs('month')).toBeUndefined();
    expect(new Menu(undefined, 1, undefined, false).stepSecs(undefined)).toBeUndefined();
  });

  const bar = (tsMin: number, value: number): BarRow => ({ ts_ns: tsMin * MINUTE, open: value, high: value + 1, low: value - 1, close: value, volume: 1, count: null, bucket_ns: null });

  it('the source timeframe shows the stored rows', () => {
    const bars = [bar(0, 1), bar(1, 2), bar(7, 3)];
    const source = MINUTE;
    // The rows are the same: no copy and no change of the open times.
    expect(rowsFor(bars, source, source)).toBe(bars);
    expect(rowsFor(bars, source, undefined)).toBe(bars);
    const five = rowsFor(bars, source, 5 * MINUTE);
    expect(five.map((b) => b.ts_ns / MINUTE)).toEqual([0, 5]);
    expect(five[0].high).toBe(3);
  });
});

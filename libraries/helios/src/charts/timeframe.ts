/**
 * Pure logic of the timeframe control of the price chart. Port of `charts/timeframe.rs` (the
 * `TimeframeBar` component is in `TimeframeBar.tsx`).
 *
 * The chart resamples the loaded bars in the browser (`resample`). A change of the timeframe is
 * instant and needs no new call to the service.
 */
import { MAX_WINDOW_BARS, type BarRow } from '../domain';
import { label, lengthNs, resample, timeframeOptions, type Timeframe, type TimeframeOption } from './resample';

/** The way to make a timeframe: resample the stored rows, or read the bars of the backtest from the catalog and resample the window. */
export type Plan = 'stored' | 'window';

/** The entries of the control and the facts that explain them. Immutable: the `with*` methods return a new menu. */
export class Menu {
  /** Entries, from short to long. */
  readonly options: readonly TimeframeOption[];
  /** Length of one stored row in nanoseconds. It is longer than a bar when the sidecar merged bars. */
  readonly rowNs: number | undefined;
  /** Largest number of run bars in one stored row. */
  readonly merge: number;

  /**
   * Builds the menu of a run. `backtestNs` is the length of one run bar (`undefined` for bars without a
   * fixed time length). `rowNs` is `undefined` for a response of an older host: the row length is then
   * the bar length times `merge`. `onGrid` is `true` when the sidecar merged the rows on a UTC grid.
   * `windowError` is the reason why the catalog could not supply the bars.
   */
  constructor(
    readonly backtestNs: number | undefined,
    merge: number,
    rowNs: number | undefined,
    readonly onGrid: boolean,
    readonly windowError: string | undefined = undefined,
  ) {
    this.merge = Math.max(merge, 1);
    this.rowNs = rowNs ?? (backtestNs === undefined ? undefined : backtestNs * this.merge);
    this.options = timeframeOptions(backtestNs, this.rowNs);
  }

  /** Returns the menu with the reason why the catalog read failed. */
  withWindowError(reason: string): Menu {
    return new Menu(this.backtestNs, this.merge, this.rowNs, this.onGrid, reason);
  }

  /** Returns the menu without the reason of a failed read, so that the chart tries the catalog again. */
  clearWindowError(): Menu {
    return new Menu(this.backtestNs, this.merge, this.rowNs, this.onGrid, undefined);
  }

  /** Returns `true` when the stored rows are longer than the bars of the run. */
  merged(): boolean {
    return this.backtestNs !== undefined && this.rowNs !== undefined && this.rowNs > this.backtestNs;
  }

  /** Returns the timeframe of the stored rows. */
  source(): Timeframe | undefined {
    return this.options.find((o) => o.is_source)?.timeframe;
  }

  /** Returns the timeframe of the backtest. */
  backtest(): Timeframe | undefined {
    return this.options.find((o) => o.is_backtest)?.timeframe;
  }

  private option(tf: Timeframe): TimeframeOption | undefined {
    return this.options.find((o) => o.timeframe === tf);
  }

  /** Returns `true` when the user can select the timeframe. */
  accepts(tf: Timeframe): boolean {
    const o = this.option(tf);
    return !!o && o.unavailable === null && !(o.needs_window && this.windowError !== undefined);
  }

  /**
   * Returns the way to make a timeframe, or `undefined` when the data cannot supply it now. This is
   * the only test that the chart uses before it shows a timeframe: the button, the selection and the
   * drawing all follow it. So the label on the chart equals the drawn data.
   */
  plan(tf: Timeframe): Plan | undefined {
    if (!this.accepts(tf)) return undefined;
    return this.needsWindow(tf) ? 'window' : 'stored';
  }

  /** Returns `true` when the chart must read the bars from the catalog to show the timeframe. */
  needsWindow(tf: Timeframe): boolean {
    return this.option(tf)?.needs_window ?? false;
  }

  /**
   * Returns the timeframe that a run opens with. A merged run opens with the timeframe of the backtest
   * (a window from the catalog) when the catalog can supply it. Other runs open with the stored rows.
   */
  defaultTimeframe(): Timeframe | undefined {
    const backtest = this.backtest();
    if (backtest !== undefined && this.merged() && this.accepts(backtest)) return backtest;
    return this.source();
  }

  /** Returns the length of one displayed bar in seconds, for the empty space beyond the data. `undefined` for a month. */
  stepSecs(tf: Timeframe | undefined): number | undefined {
    const chosen = tf ?? this.source();
    const ns = chosen === undefined ? undefined : lengthNs(chosen);
    return ns === undefined ? undefined : ns / 1e9;
  }

  /** Returns the label of the run bars, for example `1m`. */
  private backtestLabel(): string {
    const tf = this.backtest();
    return tf === undefined ? 'run' : label(tf);
  }

  /** Returns the label of the stored rows. */
  private rowLabel(): string {
    const tf = this.source();
    return tf === undefined ? 'stored' : label(tf);
  }

  /** Explains why an entry is not available. `undefined` for an available entry. */
  reason(option: TimeframeOption): string | undefined {
    const name = label(option.timeframe);
    const backtest = this.backtestLabel();
    switch (option.unavailable) {
      case 'not_time_based':
        return 'These bars have no fixed time length. The chart cannot change the timeframe.';
      case 'too_low':
        return `The bars of the run have ${backtest}. The chart cannot show a lower timeframe.`;
      case 'not_multiple':
        return `${name} is not a whole multiple of ${backtest}, the length of one bar of the run.`;
    }
    if (this.windowError !== undefined && option.needs_window) {
      return `The chart cannot read ${backtest} bars from the catalog: ${this.windowError} The chart shows the stored bars.`;
    }
    return undefined;
  }

  /** Returns the tooltip of an entry. */
  tooltip(option: TimeframeOption): string {
    const why = this.reason(option);
    if (why !== undefined) return why;
    let text = `Show ${label(option.timeframe)} bars.`;
    if (option.needs_window) text += ' The chart reads the bars from the catalog and shows a window of the run.';
    if (option.is_backtest) text += ' This is the timeframe of the backtest.';
    else if (option.is_source) text += ' This is the timeframe of the stored bars.';
    return text;
  }

  /**
   * Returns the short text and the tooltip of the merge notice. `undefined` without a merge.
   * `limit` is the chart bar limit of the settings. It can differ from the limit of the run.
   */
  mergeNote(limit: number | undefined): [string, string] | undefined {
    if (!this.merged()) return undefined;
    // The service never reads more than this number of bars for a window.
    const window = limit === undefined ? undefined : Math.min(limit, MAX_WINDOW_BARS);
    const backtest = this.backtestLabel();
    const row = this.rowLabel();
    const short = `Stored bars: ${row}`;
    const now = limit === undefined ? '' : ` The limit is now ${limit}.`;
    const size = window === undefined ? '' : ` A window holds at most ${window} bars.`;
    const how = this.onGrid
      ? `The sidecar merged the bars into ${row} candles on a UTC time grid. Each higher timeframe that is a multiple of ${row} is exact.`
      : `The sidecar merged ${this.merge} bars of ${backtest} into one candle. A higher timeframe is correct only to the size of one merged candle.`;
    const long =
      `The run has more bars than the chart bar limit. ${how} ` +
      `A lower timeframe reads the ${backtest} bars from the catalog and shows a window.${size} ` +
      `To store more detail, raise the chart bar limit in Settings and run the backtest again.${now} ` +
      'The statistics do not change.';
    return [short, long];
  }
}

/**
 * Returns the bars to draw for a timeframe. The stored rows are drawn as they are (the same array)
 * for the timeframe of the source and when no timeframe is set.
 */
export function rowsFor(bars: readonly BarRow[], source: Timeframe | undefined, tf: Timeframe | undefined): readonly BarRow[] {
  return tf !== undefined && tf !== source ? resample(bars, tf) : bars;
}

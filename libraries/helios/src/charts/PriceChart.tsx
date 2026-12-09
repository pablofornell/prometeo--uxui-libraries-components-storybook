/**
 * Price chart: candles, volume and fill markers of one run, with the timeframe control and the window
 * mode for runs with merged bars. Port of `PriceChart` in `charts/price.rs`.
 *
 * App couplings of the original and their replacements:
 * - `use_api().get_chart_data` / `get_chart_window` → the `fetchData` and `fetchWindow` props (D18).
 * - `use_app().settings.chart_bar_limit` → the `barLimit` prop.
 * - `use_app().chart_timeframes` (the choice of the user for a run, for the session) → `chartTimeframes`.
 * - `use_app().theme` → `watchTheme()` (`<html data-theme>`).
 * - `spawn_local_scoped_with_cancellation` → an `AbortSignal` for the fetch and stale-ticket guards.
 */
import { batch, createEffect, createSignal, on, onCleanup, onMount, Show, untrack } from 'solid-js';
import * as fmt from '../lib/fmt';
import { observeSize } from '../lib/resize';
import { NANOS_PER_SECOND, type ApiError, type ChartData, type ChartWindow, type ChartWindowRequest } from '../domain';
import { keyMove, type PriceLink } from './link';
import { Chart, type Series } from './lwc';
import * as markers from './markers';
import type { MarkerPoint } from './markers';
import { build, Loaded, statusText, volumePoints, type VolumeBar } from './price';
import { sat, type Timeframe } from './resample';
import type { RangeSync } from './sync';
import { ChartTheme, PRICE_SCALE_WIDTH, watchTheme } from './theme';
import { Menu } from './timeframe';
import { TimeframeBar } from './TimeframeBar';
import { TimeAxis } from './timemap';
import * as win from './window';

/** The timeframe that the user picked for each run. The choice holds for the session (Rust: `AppState::chart_timeframes`). */
export const chartTimeframes = new Map<string, Timeframe>();

export interface PriceChartProps {
  /** The run. A new id loads its data. */
  runId: string;
  /** Loads the stored rows and the fills of a run (`get_chart_data`). A rejection with an `ApiError` shows `code: message`. */
  fetchData: (runId: string, signal: AbortSignal) => Promise<ChartData>;
  /** Reads a window of the run bars from the catalog (`get_chart_window`). Only runs with merged rows call it. */
  fetchWindow: (request: ChartWindowRequest, signal: AbortSignal) => Promise<ChartWindow>;
  /** Shares the visible time range with other charts. */
  sync?: RangeSync;
  /** The link to the equity chart: the view, the crosshair and the jump to a time. */
  link?: PriceLink;
  /** The chart bar limit of the settings. A window has at most this number of bars. Default 20 000. */
  barLimit?: number;
}

interface Handle {
  chart: Chart;
  candles: Series<'Candlestick'>;
  volume: Series<'Histogram'>;
  points: MarkerPoint[];
  /** Volume bars without colors. A theme change colors them again. */
  volumeBars: VolumeBar[];
  /** Times of the candles. They convert the view between the charts. */
  axis: TimeAxis;
  /** Close price of each candle. The linked crosshair uses it. */
  closes: number[];
}

/** What the header shows while the chart draws a window. */
interface WindowInfo {
  shown: number;
  total: number;
  edges: win.Edges;
}

/** A request to show a timeframe. `initial` for the opening of a run: the window starts around the last fill and the chart fits it. */
interface ShowRequest {
  timeframe: Timeframe;
  initial: boolean;
}

/** A request to read a window from the catalog. */
interface Read {
  range: win.Range;
  /** The timeframe to show when the read ends. */
  timeframe: Timeframe;
  /** `true` when the chart fits the data after the read. Else it keeps the visible time range. */
  fresh: boolean;
  /** `true` for the opening of a run. A retry repeats it. */
  initial: boolean;
  /** A jump from the equity chart: the time (seconds) to centre on and the width of the view in bars. */
  center: [number, number] | undefined;
}

/** Turns a rejection into an `ApiError`. */
function asApiError(error: unknown): ApiError {
  if (error && typeof error === 'object' && 'code' in error && 'message' in error) return error as ApiError;
  return { code: 'error', message: error instanceof Error ? error.message : String(error) };
}

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

/** Candlestick chart with buy and sell markers. */
export function PriceChart(props: PriceChartProps) {
  const sync = untrack(() => props.sync);
  const link = untrack(() => props.link);
  const themeVersion = watchTheme();
  let host!: HTMLDivElement;
  let h: Handle | undefined;
  let disposed = false;
  const [created, setCreated] = createSignal(false);
  const [visible, setVisible] = createSignal<[number, number] | undefined>(undefined);
  const [markerVersion, setMarkerVersion] = createSignal(0);
  const [status, setStatus] = createSignal('Loading chart data...');
  const [failure, setFailure] = createSignal<ApiError>();
  const [hint, setHint] = createSignal('');
  let generation = 0;
  // The loaded data and the timeframe control.
  let loaded: Loaded | undefined;
  const [menu, setMenu] = createSignal<Menu>();
  const [timeframe, setTimeframe] = createSignal<Timeframe>();
  const [dataVersion, setDataVersion] = createSignal(0);
  // `true` after a load: the next draw fits the view. A timeframe change keeps the view.
  let fitNext = false;
  // Last visible logical range of the chart. A timeframe change converts it to the new bars.
  let logical: [number, number] | undefined;
  // The timeframe and the data version that the chart shows. A repeated trigger draws nothing.
  let drawn: [Timeframe | undefined, number] = [undefined, -1];
  // The timeframe that the user asked for while a window read runs.
  const [pending, setPending] = createSignal<Timeframe>();
  const [loading, setLoading] = createSignal(false);
  const [windowInfo, setWindowInfo] = createSignal<WindowInfo>();
  let barsTotal = 0;
  // A note about the last window read that is not an error: the range has no bars.
  const [notice, setNotice] = createSignal<string>();
  // The request that a failed read stopped. The Retry button repeats it.
  let retryShow: ShowRequest | undefined;
  // Number of the last window request. The answer to an older request is stale and is dropped.
  let windowTicket = 0;
  // A jump from the equity chart that waits for its window. The next draw centres on it instead of fitting.
  let centerNext: [number, number] | undefined;
  // Range events before the first fit come from the empty chart. They must not reach the other chart.
  let ready = false;
  // A fit that waited because the chart was hidden.
  let fitPending = false;
  let stopObserver: (() => void) | undefined;
  // The requests in flight. Disposal aborts them (Rust: the task stops with its owner).
  const inFlight = new Set<AbortController>();
  const abortInFlight = () => {
    for (const controller of inFlight) controller.abort();
    inFlight.clear();
  };
  const chartId = sync ? sync.register() : 0;
  // The chart that the user touches leads the sync group.
  const lead = () => sync?.lead(chartId);

  // The chart bar limit of the settings. A window has at most this number of bars.
  const barLimit = () => win.limit(untrack(() => props.barLimit));

  // Reads a window of the run from the catalog and draws it. A newer request makes this one stale.
  // A range without bars is a note, not an error. A failed read leaves the stored rows on the chart.
  // It turns the window timeframes off until the user presses Retry.
  const readWindow = (job: Read) =>
    untrack(() => {
      const ticket = ++windowTicket;
      const run = props.runId;
      const runGeneration = generation;
      batch(() => {
        setPending(job.timeframe);
        setLoading(true);
        setNotice(undefined);
      });
      const request: ChartWindowRequest = {
        run_id: run,
        from_at: Math.floor(job.range.from_ns / 1_000_000),
        to_at: Math.floor(job.range.to_ns / 1_000_000),
      };
      const controller = new AbortController();
      inFlight.add(controller);
      props
        .fetchWindow(request, controller.signal)
        .then(
          (ok): win.WindowResult => ({ ok }),
          (error): win.WindowResult | undefined => (isAbort(error) ? undefined : { err: asApiError(error) }),
        )
        .then((result) => {
          inFlight.delete(controller);
          if (!result || disposed || windowTicket !== ticket || generation !== runGeneration) return;
          const outcome = win.outcome(result);
          batch(() => {
            setLoading(false);
            setPending(undefined);
            switch (outcome.kind) {
              case 'gap':
                // A data gap, not a failure: the chart keeps what it shows.
                setNotice('The catalog has no bars in this time range. Choose another range.');
                break;
              case 'bars': {
                const rowNs = untrack(menu)?.rowNs ?? 1;
                if (loaded) {
                  const first = loaded.bars[0]?.ts_ns ?? 0;
                  const last = loaded.bars[loaded.bars.length - 1]?.ts_ns ?? 0;
                  const edges = win.edges(outcome.read.bars, first, last, rowNs, outcome.read.truncated);
                  loaded.window = { rows: outcome.read.bars, edges };
                  loaded.useWindow = true;
                }
                fitNext = job.fresh;
                centerNext = job.center;
                setTimeframe(() => job.timeframe);
                setDataVersion((v) => v + 1);
                break;
              }
              case 'failed':
                if (job.center) {
                  // A jump from the equity chart: keep the bars on the chart and show the reason.
                  setNotice(`The catalog read for this time failed: ${outcome.message}`);
                } else {
                  // Fall back to the stored rows. The reason stays in the header.
                  retryShow = { timeframe: job.timeframe, initial: job.initial };
                  const failed = untrack(menu)?.withWindowError(outcome.message);
                  setMenu(failed);
                  if (loaded?.fallBack()) {
                    fitNext = true;
                    setTimeframe(() => failed?.defaultTimeframe());
                    setDataVersion((v) => v + 1);
                  }
                }
                break;
            }
          });
        });
    });

  // Shows a timeframe. A timeframe that the stored rows cannot make needs a window of the catalog.
  // The menu decides (`Menu.plan`): the chart never draws data under a label that it does not match.
  const show = (go: ShowRequest) =>
    untrack(() => {
      // A new request makes an older read stale.
      windowTicket++;
      batch(() => {
        setLoading(false);
        setPending(undefined);
        setNotice(undefined);
      });
      const current = menu();
      if (!current) return;
      const wanted = go.timeframe;
      const plan = current.plan(wanted);
      if (plan === undefined) return;
      if (plan === 'stored') {
        if (loaded) loaded.useWindow = false;
        batch(() => {
          setTimeframe(() => wanted);
          setDataVersion((v) => v + 1);
        });
        return;
      }
      const barNs = current.backtestNs;
      const rowNs = current.rowNs;
      if (barNs === undefined || rowNs === undefined) return;
      // The time where the user looks. The opening of a run has no view yet.
      const view = go.initial ? undefined : visible();
      const centre = view ? Math.trunc(((view[0] + view[1]) / 2) * 1e9) : undefined;
      // The window that the chart holds serves any timeframe, if it contains the view.
      const reusable = !!loaded?.window && win.reusable(loaded.window.rows, barNs, centre);
      if (reusable && !go.initial) {
        if (loaded) loaded.useWindow = true;
        batch(() => {
          setTimeframe(() => wanted);
          setDataVersion((v) => v + 1);
        });
        return;
      }
      const span = win.spanNs(barLimit(), barNs);
      const first = loaded?.bars[0]?.ts_ns;
      const lastRow = loaded?.bars[loaded.bars.length - 1]?.ts_ns;
      if (!loaded || first === undefined || lastRow === undefined) return;
      const last = sat(lastRow + rowNs);
      // A later change of the timeframe opens the window where the user looks.
      const range = centre !== undefined ? win.around(centre, span, first, last) : win.initialRange(loaded.markers, span, first, last);
      readWindow({ range, timeframe: wanted, fresh: go.initial, initial: go.initial, center: undefined });
    });

  // The user moves the window to earlier or later bars. The window overlaps half of the old one.
  const moveWindow = (earlier: boolean) =>
    untrack(() => {
      const current = menu();
      const barNs = current?.backtestNs;
      const rowNs = current?.rowNs;
      const wanted = timeframe();
      if (barNs === undefined || rowNs === undefined || wanted === undefined || !loaded) return;
      const span = win.spanNs(barLimit(), barNs);
      const first = loaded.bars[0]?.ts_ns;
      const lastRow = loaded.bars[loaded.bars.length - 1]?.ts_ns;
      const active = loaded.activeWindow();
      if (first === undefined || lastRow === undefined || !active) return;
      const range = win.moved(active.rows, barNs, span, earlier, first, sat(lastRow + rowNs));
      if (range) readWindow({ range, timeframe: wanted, fresh: true, initial: false, center: undefined });
    });

  // The user picks a timeframe. The choice holds for this run during the session.
  const select = (chosen: Timeframe) =>
    untrack(() => {
      // The menu must supply the timeframe now. A button that is off never gets here, and a late click
      // after a failed read is dropped.
      const current = menu();
      if (!current || current.plan(chosen) === undefined) return;
      chartTimeframes.set(props.runId, chosen);
      show({ timeframe: chosen, initial: false });
    });

  // The user presses Retry after a failed read. The chart tries the catalog again.
  const retry = () => {
    setMenu((m) => m?.clearWindowError());
    if (retryShow) show(retryShow);
  };

  // The equity chart asks for a time. The chart centres on it and keeps its zoom. When the window of
  // the chart does not hold the time, the chart reads a new window around it. A failed read keeps the
  // view and shows the reason.
  const jumpTo = (secs: number) =>
    untrack(() => {
      if (!ready) return;
      const current = menu();
      if (!current) return;
      const width = logical ? Math.max(logical[1] - logical[0], 1) : 100;
      const timeNs = sat(secs * NANOS_PER_SECOND);
      let plan: win.Jump | undefined;
      const barNs = current.backtestNs;
      const rowNs = current.rowNs;
      if (barNs !== undefined && rowNs !== undefined) {
        const first = loaded?.bars[0]?.ts_ns;
        const lastRow = loaded?.bars[loaded.bars.length - 1]?.ts_ns;
        if (loaded && first !== undefined && lastRow !== undefined) {
          const span = win.spanNs(barLimit(), barNs);
          plan = win.jump(loaded.activeWindow()?.rows, barNs, span, timeNs, first, sat(lastRow + rowNs));
        }
      } else {
        plan = { kind: 'here' };
      }
      if (plan?.kind === 'here') {
        const range = h?.axis.centredRange(secs, width);
        if (h && range) h.chart.setVisibleLogicalRange(range[0], range[1]);
      } else if (plan?.kind === 'read') {
        const wanted = timeframe();
        if (wanted !== undefined) readWindow({ range: plan.range, timeframe: wanted, fresh: true, initial: false, center: [secs, width] });
      }
    });

  // The timeframe that the control marks: the request that is still running, else the one on the chart.
  const shown = () => pending() ?? timeframe();

  // Create the chart when the container exists.
  onMount(() => {
    const theme = ChartTheme.read();
    const chart = Chart.create(host, theme.chartOptions());
    if (!chart) {
      setStatus('The chart library is not loaded.');
      return;
    }
    chart.onVisibleRange((from, to) => {
      setVisible([from, to]);
      link?.setView([from, to]);
    });
    if (link) {
      // Only the pointer of the user counts. The crosshair that the equity chart sets gives no event
      // with a time. A pointer that leaves the chart gives no time, and that counts too.
      chart.onCrosshair((time, user) => {
        if (user || time === undefined) {
          const next = time === undefined ? undefined : Math.trunc(time);
          if (untrack(link.fromPrice) !== next) link.setFromPrice(next);
        }
      });
    }
    chart.onVisibleLogicalRange((from, to) => {
      logical = [from, to];
      // Only the leader publishes. A range that this chart gets from the other chart must not go back.
      if (!sync || !ready || !sync.isLeader(chartId)) return;
      const range = h?.axis.rangeToTime(from, to);
      if (range) sync.publish(chartId, range[0], range[1]);
    });
    const candles = chart.addSeries('Candlestick', theme.candleOptions(), 0);
    const volume = chart.addSeries('Histogram', theme.volumeOptions(), 0);
    volume.applyPriceScaleOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    candles.applyPriceScaleOptions({ scaleMargins: { top: 0.08, bottom: 0.2 } });
    h = { chart, candles, volume, points: [], volumeBars: [], axis: new TimeAxis(), closes: [] };
    // The zoom-out limit follows the width. A fit that waited for a size runs now.
    stopObserver = observeSize(host, (width, height) => {
      if (width > 0 && height > 0 && h && !disposed) {
        const bars = h.closes.length;
        h.chart.followSize(width - PRICE_SCALE_WIDTH, bars);
        if (fitPending && bars > 0 && h.chart.fitDefault(bars)) fitPending = false;
      }
    });
    // The chart that the user touches leads the sync group.
    for (const type of ['pointerdown', 'wheel', 'touchstart']) host.addEventListener(type, lead, { capture: true, passive: true });
    setCreated(true);
  });

  onCleanup(() => {
    disposed = true;
    abortInFlight();
    stopObserver?.();
    for (const type of ['pointerdown', 'wheel', 'touchstart']) host?.removeEventListener(type, lead, { capture: true });
    h?.chart.remove();
    h = undefined;
  });

  // Load data when the run changes.
  createEffect(() => {
    const id = props.runId;
    if (!created()) return;
    // A new run stops the requests of the old one (the generation check below still guards the
    // answers that arrive anyway).
    abortInFlight();
    if (id === '') return;
    untrack(() => {
      const ticket = ++generation;
      ready = false;
      batch(() => {
        setStatus('Loading chart data...');
        setFailure(undefined);
      });
      const controller = new AbortController();
      inFlight.add(controller);
      // The request stops when the chart goes away or the run changes.
      props.fetchData(id, controller.signal).then(
        (data) => {
          inFlight.delete(controller);
          if (disposed || generation !== ticket) return;
          const newMenu = new Menu(data.bar_ns ?? undefined, data.merge, data.row_ns ?? undefined, data.on_grid);
          // The choice of the user holds for this run during the session.
          const saved = chartTimeframes.get(id);
          const chosen = saved !== undefined && newMenu.accepts(saved) ? saved : undefined;
          const start = chosen ?? newMenu.defaultTimeframe();
          const needsWindow = start !== undefined && newMenu.needsWindow(start);
          const stored = newMenu.source();
          windowTicket++;
          batch(() => {
            setLoading(false);
            setPending(undefined);
            barsTotal = data.bars_total;
            loaded = new Loaded(data.bars, data.markers, newMenu);
            setMenu(newMenu);
            fitNext = true;
            // A window timeframe starts with the stored rows, so that the chart is never empty.
            // The window replaces them when the read ends.
            setTimeframe(() => (needsWindow ? stored : start));
            setDataVersion((v) => v + 1);
          });
          if (needsWindow && start !== undefined) show({ timeframe: start, initial: true });
        },
        (error) => {
          inFlight.delete(controller);
          if (isAbort(error) || disposed || generation !== ticket) return;
          setFailure(asApiError(error));
        },
      );
    });
  });

  // Draw the bars of the timeframe. A new run fits the view. A new timeframe keeps the time range.
  createEffect(() => {
    const chosen = timeframe();
    const version = dataVersion();
    if (!created() || (drawn[0] === chosen && drawn[1] === version)) return;
    drawn = [chosen, version];
    untrack(() => {
      if (!loaded || !h) return;
      const built = build(loaded, chosen);
      const active = loaded.activeWindow();
      // In a window the fills are the ones that the window shows.
      const fills = active ? built.points.length : loaded.markers.length;
      setWindowInfo(active ? { shown: active.rows.length, total: barsTotal, edges: active.edges } : undefined);
      const fresh = fitNext;
      fitNext = false;
      const center = centerNext;
      centerNext = undefined;
      const theme = ChartTheme.read();
      setStatus(statusText(built.candles.length, fills));
      const step = menu()?.stepSecs(chosen);
      // Read the time range before the data changes. It uses the old bars.
      const keep = fresh || !logical ? undefined : h.axis.rangeToTime(logical[0], logical[1]);
      h.candles.setData(built.candles);
      h.volume.setData(volumePoints(built.volumeBars, theme));
      h.points = built.points;
      h.volumeBars = built.volumeBars;
      h.closes = built.candles.map((c) => c.close);
      const times = built.candles.map((c) => c.time);
      h.axis = step === undefined ? new TimeAxis(times) : TimeAxis.withStep(times, step);
      // The user can zoom out to all bars of the new data.
      h.chart.followPlot(h.closes.length);
      // A jump from the equity chart centres on its time and keeps the width of the view.
      const centred = center && h.axis.centredRange(center[0], center[1]);
      if (centred) {
        h.chart.setVisibleLogicalRange(centred[0], centred[1]);
      } else {
        // A view that the new bars do not cover (a window far from the old view) is not kept.
        const kept = keep && h.axis.mostlyCovers(keep[0], keep[1]) ? h.axis.rangeToLogical(keep[0], keep[1]) : undefined;
        if (kept) h.chart.setVisibleLogicalRange(kept[0], kept[1]);
        // The default view is the same as before the zoom-out limit moved. A chart that is hidden
        // cannot fit, so the fit waits for its size.
        else if (!h.chart.fitDefault(h.closes.length)) fitPending = true;
      }
      ready = true;
      if (fresh) setVisible(undefined);
      setMarkerVersion((v) => v + 1);
    });
  });

  // Draw the markers that are in view.
  createEffect(() => {
    const range = visible();
    markerVersion();
    themeVersion();
    const theme = ChartTheme.read();
    if (!h) return;
    const points = h.points;
    const [from, to] = range ?? [points[0]?.secs ?? 0, points[points.length - 1]?.secs ?? 0];
    const selection = markers.select(points, from, to);
    if (selection.kind === 'draw') {
      h.candles.setMarkers(markers.toJson(points.slice(selection.start, selection.end), theme));
      setHint('');
    } else {
      h.candles.setMarkers([]);
      setHint(`${fmt.count(selection.count)} fills in view. Zoom in to see the markers.`);
    }
  });

  // Apply a new theme.
  createEffect(
    on(
      themeVersion,
      () => {
        if (!h) return;
        const theme = ChartTheme.read();
        h.chart.applyOptions(theme.chartOptions());
        h.candles.applyOptions(theme.candleOptions());
        h.volume.applyOptions(theme.volumeOptions());
        // The colors are part of the data. Build the data again.
        h.volume.setData(volumePoints(h.volumeBars, theme));
      },
      { defer: true },
    ),
  );

  // Follow the requests and the pointer of the equity chart.
  if (link) {
    createEffect(() => {
      const focus = link.focus();
      if (focus) jumpTo(focus[0]);
    });
    createEffect(() => {
      const time = link.fromEquity();
      if (!created() || !h) return;
      const at = time === undefined ? undefined : h.axis.nearestIndex(time);
      const secs = at === undefined ? undefined : h.axis.timeAt(at);
      const close = at === undefined ? undefined : h.closes[at];
      if (secs !== undefined && close !== undefined) h.chart.setCrosshair(h.candles, secs, close);
      else h.chart.clearCrosshair();
    });
  }

  // Left and Right move the view, plus and minus zoom, 0 fits.
  const onKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !h) return;
    const range = h.chart.visibleLogicalRange();
    const action = range && keyMove(event.key, range[0], range[1]);
    if (!action) return;
    if (action.kind === 'range') h.chart.setVisibleLogicalRange(action.from, action.to);
    else h.chart.fitDefault(h.closes.length);
    event.preventDefault();
    event.stopPropagation();
  };

  // Follow the range of the other charts.
  if (sync) {
    createEffect(() => {
      const range = sync.foreign(chartId);
      if (!range || sync.isLeader(chartId) || !ready || !h) return;
      const logicalRange = h.axis.rangeToLogical(range[0], range[1]);
      if (logicalRange) h.chart.setVisibleLogicalRange(logicalRange[0], logicalRange[1]);
    });
  }

  return (
    <div class="relative isolate h-full w-full min-h-0">
      <div
        ref={host}
        class="absolute inset-0"
        tabindex="0"
        role="img"
        data-chart="price"
        aria-label={`Price chart with trade markers. ${status().replace(/\.+$/, '')}. Left and Right move the view. Plus and minus zoom. 0 fits all data.`}
        onKeyDown={onKey}
      />
      {/* `z-[3]`: the canvases of the library have z-index 1 and 2; without it the message sits under them (a fix over the source). */}
      <Show when={failure()}>
        {(e) => (
          <div class="absolute inset-0 z-[3] flex items-center justify-center bg-bg-0/80 text-danger-text">{`${e().code}: ${e().message}`}</div>
        )}
      </Show>
      <div class="absolute left-2 right-2 top-1.5 z-10 flex flex-wrap items-center gap-2 text-xs text-text-1 pointer-events-none">
        <div class="flex items-center gap-2 px-1.5 rounded-xs bg-glass-2 border border-glass-border">
          <span>{status()}</span>
          <Show when={hint() !== ''}>
            <span class="text-warn">{hint()}</span>
          </Show>
        </div>
        <TimeframeBar menu={menu()} selected={shown()} onSelect={select} />
        <Show when={loading()}>
          <span class="px-1.5 rounded-xs bg-glass-2 border border-glass-border text-accent-2 animate-pulse">Loading bars...</span>
        </Show>
        <Show when={windowInfo()}>
          {(info) => (
            <div
              class="flex items-center gap-1 px-1.5 rounded-xs bg-glass-2 border border-glass-border pointer-events-auto"
              title="The chart reads the bars of the backtest from the catalog, a window at a time. Move the window to see other bars."
            >
              <WindowButton label="< Earlier" title="Show earlier bars" enabled={info().edges.more_before} onPress={() => moveWindow(true)} />
              <span class="text-accent-2">{win.status(info().shown, info().total)}</span>
              <WindowButton label="Later >" title="Show later bars" enabled={info().edges.more_after} onPress={() => moveWindow(false)} />
            </div>
          )}
        </Show>
        <Show when={windowInfo() === undefined ? menu()?.mergeNote(props.barLimit) : undefined}>
          {(note) => (
            <span class="px-1.5 rounded-xs bg-glass-2 border border-glass-border text-warn pointer-events-auto cursor-help" title={note()[1]}>
              {note()[0]}
            </span>
          )}
        </Show>
        <Show when={menu()?.windowError}>
          {(reason) => (
            <span class="flex items-center gap-1 px-1.5 rounded-xs bg-glass-2 border border-glass-border text-warn pointer-events-auto">
              <span class="cursor-help" title={`The chart cannot read the bars of the backtest from the catalog: ${reason()}`}>
                Catalog read failed. Shows stored bars.
              </span>
              <button
                type="button"
                title="Try to read the bars from the catalog again"
                class="px-1 rounded-xs text-text-0 hover:bg-bg-hover"
                onClick={retry}
              >
                Retry
              </button>
            </span>
          )}
        </Show>
        <Show when={notice()}>
          {(text) => <span class="px-1.5 rounded-xs bg-glass-2 border border-glass-border text-warn pointer-events-auto">{text()}</span>}
        </Show>
      </div>
    </div>
  );
}

/** A small text button of the window chip. A button that is off stays on screen and explains itself. */
function WindowButton(props: { label: string; title: string; enabled: boolean; onPress: () => void }) {
  return (
    <button
      type="button"
      title={props.title}
      aria-disabled={props.enabled ? 'false' : 'true'}
      class={props.enabled ? 'px-1 rounded-xs text-text-1 hover:bg-bg-hover hover:text-text-0' : 'px-1 rounded-xs text-text-1 opacity-40 cursor-not-allowed'}
      onClick={() => {
        if (props.enabled) props.onPress();
      }}
    >
      {props.label}
    </button>
  );
}

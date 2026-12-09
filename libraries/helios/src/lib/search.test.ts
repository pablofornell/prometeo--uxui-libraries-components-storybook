// Port of the `#[cfg(test)]` cases of `src/search.rs`.
import { describe, expect, it } from 'vitest';
import type { RunRecord, RunStatus, RunSummary, StrategyInfo, StrategyList, StrategySource, Timestamp } from '../domain';
import { DASH } from './fmt';
import {
  PAGE_SIZE,
  MORE_KEY,
  UNKNOWN,
  type DateFilter,
  type Entry,
  type Facet,
  type Filters,
  type Group,
  type Hit,
  type Kind,
  type Sort,
  bucket,
  buildListing,
  dateCounts,
  dateFilterAccepts,
  dateFilterIsAll,
  decodeList,
  emptyFilters,
  encodeList,
  entryTags,
  facetOptions,
  filtersIsEmpty,
  groupKey,
  activeCount,
  hiddenWithoutRuns,
  kindGroups,
  kindSorts,
  layout,
  layoutIndexAt,
  layoutKeys,
  layoutSelectable,
  listOptions,
  listingFlat,
  listingItem,
  page,
  parseGroup,
  parseSort,
  pushRecent,
  resolveRecent,
  resolveSelection,
  runEntries,
  segments,
  sortKey,
  step,
  strategyEntries,
  textHits,
  toggleFilter,
  valueLabel,
} from './search';

// ---- fixtures ----

const at = (y: number, m: number, d: number, h: number, min: number, s: number): Timestamp =>
  Date.UTC(y, m - 1, d, h, min, s);

const now = (): Timestamp => at(2026, 11, 5, 15, 30, 0);

/** Midnight UTC of a day (a chrono `NaiveDate`). */
const day = (y: number, m: number, d: number): Timestamp => Date.UTC(y, m - 1, d);

const SECOND = 1000;
const MINUTE = 60 * SECOND;

function summary(ret: number, sharpe: number | null, drawdown: number): RunSummary {
  return {
    currency: 'USD',
    starting_balance: 1000.0,
    ending_balance: 1000.0 * (1.0 + ret),
    total_pnl: 1000.0 * ret,
    total_return: ret,
    max_drawdown: drawdown,
    sharpe_ratio: sharpe,
    sortino_ratio: null,
    profit_factor: null,
    win_rate: null,
    expectancy: null,
    total_orders: 0,
    total_fills: 0,
    total_positions: 4,
    bars_processed: 0,
    unrealized_pnl: 0.0,
    annualization_days: null,
    stats_version: null,
    stats: {},
  };
}

function run(
  id: string,
  name: string,
  strategy: string,
  instrument: string,
  timeframe: string | null,
  created: Timestamp,
  status: RunStatus,
): RunRecord {
  const base = at(2026, 1, 1, 0, 0, 0);
  return {
    id,
    name,
    status,
    categories: { strategy, instrument, timeframe },
    config: {
      venue: { name: 'SIM' },
      instrument_id: instrument,
      bar_type: `${instrument}-1-MINUTE-LAST-EXTERNAL`,
      start_at: base,
      end_at: base,
      strategy: { id: strategy, params: {} },
      annualization_days: 252,
    },
    created_at: created,
    started_at: null,
    finished_at: null,
    error: null,
    summary: status === 'completed' ? summary(0.1, 1.5, -0.05) : null,
    sweep_id: null,
    progress: 1.0,
  };
}

const EMA = 'pkg.ema_cross:EMACross';
const BOLL = 'mean_reversion:Boll';

function sampleRuns(): RunRecord[] {
  const a = run('r1', 'EMACross gold 2024', EMA, 'XAU/USD.SIM', '1m', at(2026, 11, 5, 9, 0, 0), 'completed');
  a.summary = summary(0.25, 2.0, -0.1);
  const b = run('r2', 'Bollinger euro', BOLL, 'EUR/USD.SIM', '5m', at(2026, 11, 4, 12, 0, 0), 'completed');
  b.summary = summary(-0.04, null, -0.2);
  const c = run('r3', 'EMACross euro bad bars', EMA, 'EUR/USD.SIM', null, at(2026, 10, 1, 8, 0, 0), 'failed');
  return [a, b, c];
}

const allHits = (entries: readonly Entry[]): Hit[] => textHits(entries, '');

/** Applies a series of toggles to empty filters (Rust: `Filters::default()` then `toggle`). */
function toggled(...steps: [Facet, string][]): Filters {
  return steps.reduce((f, [facet, value]) => toggleFilter(f, facet, value), emptyFilters());
}

/** Indexes of the listing in display order. */
function order(entries: Entry[], hits: Hit[], filters: Filters, sort: Sort, group: Group, kind: Kind, cap: number) {
  return listingFlat(buildListing(entries, hits, filters, listOptions(sort, group, kind, now(), cap))).map(
    (h) => h.index,
  );
}

describe('search', () => {
  it('empty query keeps the order', () => {
    const entries = runEntries(sampleRuns());
    const hits = textHits(entries, '   ');
    expect(hits.map((h) => h.index)).toEqual([0, 1, 2]);
  });

  it('a word matches the title and reports positions', () => {
    const entries = runEntries(sampleRuns());
    const hits = textHits(entries, 'gold');
    expect(hits.length).toBe(1);
    expect(hits[0].index).toBe(0);
    expect(hits[0].titlePos).toEqual([9, 10, 11, 12]);
  });

  it('every word must match', () => {
    const entries = runEntries(sampleRuns());
    // "ema" is in runs 0 and 2. "xau" is only in the instrument of run 0 (subtitle).
    const hits = textHits(entries, 'ema xau');
    expect(hits.map((h) => h.index)).toEqual([0]);
    expect(hits[0].subPos.length).toBeGreaterThan(0);
    expect(textHits(entries, 'ema nothing')).toEqual([]);
  });

  it('fuzzy letters match but a spread match does not', () => {
    const entries = runEntries(sampleRuns());
    expect(textHits(entries, 'emcr').length).toBe(2);
    // The letters exist in the text, but far apart.
    expect(textHits(entries, 'gtsm')).toEqual([]);
  });

  it('a whole word beats scattered letters', () => {
    const entries = runEntries(sampleRuns());
    const hits = textHits(entries, 'euro');
    expect(hits.length).toBe(2);
    // "Bollinger euro" is shorter, but both match as whole words. The order is stable.
    expect(hits[0].score).toBeGreaterThanOrEqual(hits[1].score);
  });

  it('hidden text matches without highlight', () => {
    const entries = runEntries(sampleRuns());
    const hits = textHits(entries, '2026-10-01');
    expect(hits.length).toBe(1);
    expect(hits[0].index).toBe(2);
    expect(hits[0].titlePos.length === 0 && hits[0].subPos.length === 0).toBe(true);
  });

  it('segments merge neighbours', () => {
    expect(segments('abcdef', [1, 2, 4])).toEqual([
      ['a', false],
      ['bc', true],
      ['d', false],
      ['e', true],
      ['f', false],
    ]);
    expect(segments('', [])).toEqual([]);
    // Positions count chars, not bytes.
    expect(segments('é-x', [2]).at(-1)).toEqual(['x', true]);
  });

  it('facets combine with and between and or inside', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const list = (f: Filters) => order(entries, hits, f, 'relevance', 'none', 'runs', 100);
    let f = emptyFilters();
    expect(list(f)).toEqual([0, 1, 2]);
    f = toggleFilter(f, 'strategy', EMA);
    expect(list(f)).toEqual([0, 2]);
    f = toggleFilter(f, 'instrument', 'EUR/USD.SIM');
    expect(list(f)).toEqual([2]);
    // A second value in one facet widens the result.
    f = toggleFilter(f, 'instrument', 'XAU/USD.SIM');
    expect(list(f)).toEqual([0, 2]);
    f = toggleFilter(f, 'timeframe', '1m');
    expect(list(f)).toEqual([0]);
    f = toggleFilter(f, 'timeframe', '1m');
    f = toggleFilter(f, 'status', 'failed');
    expect(list(f)).toEqual([2]);
    f = emptyFilters();
    expect(filtersIsEmpty(f)).toBe(true);
    expect(list(f)).toEqual([0, 1, 2]);
  });

  it('a run without a timeframe has its own value', () => {
    const entries = runEntries(sampleRuns());
    expect(entryTags(entries[2], 'timeframe')).toEqual([UNKNOWN]);
    const hits = allHits(entries);
    let f = toggled(['timeframe', '1m'], ['timeframe', '5m']);
    let listing = buildListing(entries, hits, f, listOptions('relevance', 'none', 'runs', now(), 10));
    // The run with no timeframe is not in "1m" or "5m".
    expect(listing.total).toBe(2);
    f = toggleFilter(f, 'timeframe', UNKNOWN);
    listing = buildListing(entries, hits, f, listOptions('relevance', 'none', 'runs', now(), 10));
    expect(listing.total).toBe(3);
    expect(valueLabel('timeframe', UNKNOWN)).toBe('Unknown');
  });

  it('date presets have exact boundaries', () => {
    // now is 2026-11-05 15:30 UTC.
    const n = now();
    const midnight = at(2026, 11, 5, 0, 0, 0);
    expect(dateFilterAccepts({ type: 'today' }, midnight, n)).toBe(true);
    expect(dateFilterAccepts({ type: 'today' }, midnight - SECOND, n)).toBe(false);
    const seven = at(2026, 10, 30, 0, 0, 0);
    expect(dateFilterAccepts({ type: 'last7' }, seven, n)).toBe(true);
    expect(dateFilterAccepts({ type: 'last7' }, seven - SECOND, n)).toBe(false);
    const thirty = at(2026, 10, 7, 0, 0, 0);
    expect(dateFilterAccepts({ type: 'last30' }, thirty, n)).toBe(true);
    expect(dateFilterAccepts({ type: 'last30' }, thirty - SECOND, n)).toBe(false);
    expect(dateFilterAccepts({ type: 'all' }, undefined, n)).toBe(true);
    expect(dateFilterAccepts({ type: 'today' }, undefined, n)).toBe(false);
  });

  it('a custom range includes both days and swaps a reversed range', () => {
    const n = now();
    const range: DateFilter = { type: 'custom', from: day(2026, 11, 1), to: day(2026, 11, 3) };
    expect(dateFilterAccepts(range, at(2026, 11, 1, 0, 0, 0), n)).toBe(true);
    expect(dateFilterAccepts(range, at(2026, 11, 3, 23, 59, 59), n)).toBe(true);
    expect(dateFilterAccepts(range, at(2026, 11, 4, 0, 0, 0), n)).toBe(false);
    expect(dateFilterAccepts(range, at(2026, 10, 31, 23, 59, 59), n)).toBe(false);
    const reversed: DateFilter = { type: 'custom', from: day(2026, 11, 3), to: day(2026, 11, 1) };
    expect(dateFilterAccepts(reversed, at(2026, 11, 2, 12, 0, 0), n)).toBe(true);
    const openEnd: DateFilter = { type: 'custom', from: day(2026, 11, 4), to: undefined };
    expect(dateFilterAccepts(openEnd, at(2030, 1, 1, 0, 0, 0), n)).toBe(true);
    expect(dateFilterAccepts(openEnd, at(2026, 11, 3, 23, 59, 59), n)).toBe(false);
    const openStart: DateFilter = { type: 'custom', from: undefined, to: day(2026, 11, 4) };
    expect(dateFilterAccepts(openStart, at(2000, 1, 1, 0, 0, 0), n)).toBe(true);
    expect(dateFilterAccepts(openStart, at(2026, 11, 5, 0, 0, 0), n)).toBe(false);
    // An empty custom range is the same as no filter.
    const none: DateFilter = { type: 'custom', from: undefined, to: undefined };
    expect(dateFilterIsAll(none) && dateFilterAccepts(none, undefined, n)).toBe(true);
  });

  it('the date filter applies in the listing', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const f: Filters = { ...emptyFilters(), date: { type: 'last7' } };
    const listing = buildListing(entries, hits, f, listOptions('relevance', 'none', 'runs', now(), 10));
    expect(listingFlat(listing).map((h) => h.index)).toEqual([0, 1]);
    expect(activeCount(f)).toBe(1);
  });

  it('counts ignore the own facet but follow the others', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const f = toggled(['strategy', EMA]);
    // Instrument counts follow the strategy filter.
    let options = facetOptions(entries, hits, f, 'instrument', now());
    expect(options.map((o) => [o.value, o.count])).toEqual([
      ['EUR/USD.SIM', 1],
      ['XAU/USD.SIM', 1],
    ]);
    // Strategy counts ignore the strategy filter itself.
    options = facetOptions(entries, hits, f, 'strategy', now());
    expect(options.map((o) => [o.label, o.count])).toEqual([
      ['EMACross', 2],
      ['Boll', 1],
    ]);
    expect(options[0].selected && !options[1].selected).toBe(true);
  });

  it('a selected value with no result stays in the menu', () => {
    const entries = runEntries(sampleRuns());
    const hits = textHits(entries, 'gold');
    const f = toggled(['instrument', 'EUR/USD.SIM']);
    const options = facetOptions(entries, hits, f, 'instrument', now());
    const eur = options.find((o) => o.value === 'EUR/USD.SIM')!;
    expect(eur.count).toBe(0);
    expect(eur.selected).toBe(true);
  });

  it('date counts follow the other filters', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    expect(dateCounts(entries, hits, emptyFilters(), now())).toEqual([3, 1, 2, 2]);
    const f = toggled(['instrument', 'EUR/USD.SIM']);
    expect(dateCounts(entries, hits, f, now())).toEqual([2, 0, 1, 1]);
  });

  it('sort puts missing values last in each direction', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const by = (sort: Sort) => order(entries, hits, emptyFilters(), sort, 'none', 'runs', 10);
    expect(by('return')).toEqual([0, 1, 2]);
    expect(by('newest')).toEqual([0, 1, 2]);
    expect(by('oldest')).toEqual([2, 1, 0]);
    // Run 1 has no Sharpe ratio, run 2 has no summary.
    expect(by('sharpe')).toEqual([0, 1, 2]);
    // The smallest drawdown first: -0.10, then -0.20, then no value.
    expect(by('drawdown')).toEqual([0, 1, 2]);
    expect(by('name')).toEqual([1, 2, 0]);
  });

  it('relevance keeps the text order', () => {
    const entries = runEntries(sampleRuns());
    const hits = textHits(entries, 'ema');
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'none', 'runs', now(), 10));
    expect(listingFlat(listing).length).toBe(2);
    expect(listingFlat(listing)[0].index).toBe(hits[0].index);
  });

  it('grouping orders the groups and puts none last', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const sections = (group: Group) =>
      buildListing(entries, hits, emptyFilters(), listOptions('relevance', group, 'runs', now(), 10)).sections;
    expect(sections('instrument').map((s) => s.label)).toEqual(['EUR/USD.SIM', 'XAU/USD.SIM']);
    expect(sections('date').map((s) => s.label)).toEqual(['Today', 'Yesterday', 'Older']);
    expect(sections('strategy')[0].label).toBe('Boll');
  });

  it('date buckets have exact boundaries', () => {
    const n = now();
    expect(bucket(at(2026, 11, 5, 0, 0, 0), n)).toBe('today');
    expect(bucket(at(2026, 11, 4, 23, 59, 59), n)).toBe('yesterday');
    expect(bucket(at(2026, 11, 4, 0, 0, 0), n)).toBe('yesterday');
    expect(bucket(at(2026, 11, 3, 23, 59, 59), n)).toBe('last7');
    expect(bucket(at(2026, 10, 30, 0, 0, 0), n)).toBe('last7');
    expect(bucket(at(2026, 10, 29, 23, 59, 59), n)).toBe('last30');
    expect(bucket(at(2026, 10, 7, 0, 0, 0), n)).toBe('last30');
    expect(bucket(at(2026, 10, 6, 23, 59, 59), n)).toBe('older');
    expect(bucket(undefined, n)).toBe('never');
    // A date in the future counts as today.
    expect(bucket(at(2027, 1, 1, 0, 0, 0), n)).toBe('today');
  });

  it('the cap cuts across groups and total stays whole', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'instrument', 'runs', now(), 2));
    expect(listing.total).toBe(3);
    expect(listing.shown).toBe(2);
    expect(listing.sections.length).toBe(1);
    expect(listing.sections[0].items.length).toBe(2);
    const zero = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'none', 'runs', now(), 0));
    expect(zero.sections).toEqual([]);
    expect(zero.total).toBe(3);
  });

  it('item follows the display order across sections', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'instrument', 'runs', now(), 10));
    expect(listingFlat(listing).map((h) => h.index)).toEqual([1, 2, 0]);
    expect(listingItem(listing, 2)?.index).toBe(0);
    expect(listingItem(listing, 3)).toBeUndefined();
  });

  it('the layout numbers rows across recent and results', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'none', 'runs', now(), 2));
    const plain = layout(listing, [], 'runs');
    expect(plain.blocks.length).toBe(1);
    expect(plain.blocks[0].label).toBeUndefined();
    expect([plain.count, plain.more, layoutSelectable(plain)]).toEqual([2, 1, 3]);
    const withRecent = layout(listing, [2, 1], 'runs');
    expect(withRecent.blocks.map((b) => b.label)).toEqual(['Recent', 'All runs']);
    const positions = withRecent.blocks.flatMap((b) => b.rows.map((r) => r.pos));
    expect(positions).toEqual([0, 1, 2, 3]);
    expect(layoutIndexAt(withRecent, 0)).toBe(2);
    expect(layoutIndexAt(withRecent, 2)).toBe(0);
    // The "Show more" row follows the last row and has no entry.
    expect(layoutSelectable(withRecent)).toBe(5);
    expect(layoutIndexAt(withRecent, 4)).toBeUndefined();
  });

  it('a group header replaces the all header', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'instrument', 'runs', now(), 10));
    const l = layout(listing, [0], 'runs');
    expect(l.blocks.map((b) => b.label)).toEqual(['Recent', 'EUR/USD.SIM', 'XAU/USD.SIM']);
    expect([l.count, l.more]).toEqual([4, 0]);
  });

  it('the selection follows its item when the list reorders', () => {
    const before = ['a', 'b', 'c', 'd'];
    // The user reads "c" at position 2. Then a run finishes and "x" ranks first.
    const after = ['x', 'a', 'b', 'c', 'd'];
    expect(resolveSelection(before, false, 'c', 2)).toBe(2);
    expect(resolveSelection(after, false, 'c', 2)).toBe(3);
    // The item went up.
    const up = ['c', 'a', 'b', 'd'];
    expect(resolveSelection(up, false, 'c', 2)).toBe(0);
  });

  it('a selection without its item keeps the position inside the list', () => {
    const list = ['a', 'b', 'c'];
    expect(resolveSelection(list, false, 'gone', 1)).toBe(1);
    expect(resolveSelection(list, false, 'gone', 9)).toBe(2);
    expect(resolveSelection(list, false, undefined, 1)).toBe(1);
    expect(resolveSelection(list, false, undefined, 0)).toBe(0);
    expect(resolveSelection([], false, 'a', 4)).toBe(0);
    expect(resolveSelection([], true, undefined, 4)).toBe(0);
  });

  it('the show more row keeps its place until it goes away', () => {
    const keys = ['a', 'b'];
    expect(resolveSelection(keys, true, MORE_KEY, 0)).toBe(2);
    // The list grew and the row is gone: the old position now shows the first new item.
    const grown = ['a', 'b', 'c'];
    expect(resolveSelection(grown, false, MORE_KEY, 2)).toBe(2);
    expect(resolveSelection(keys, true, undefined, 7)).toBe(2);
  });

  it('a recent row and a result row of one entry have different keys', () => {
    const entries = runEntries(sampleRuns());
    const hits = allHits(entries);
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'none', 'runs', now(), 10));
    const l = layout(listing, [1], 'runs');
    const keys = layoutKeys(l, entries);
    expect(keys.length).toBe(4);
    expect(keys[0]).toBe('recent:r2');
    expect(keys[2]).toBe('r2');
    // Hover on the result row of r2 selects that row and not the recent row.
    expect(resolveSelection(keys, false, 'r2', 0)).toBe(2);
    expect(resolveSelection(keys, false, 'recent:r2', 3)).toBe(0);
  });

  it('the arrow keys wrap around', () => {
    expect(step(0, 3, true)).toBe(1);
    expect(step(2, 3, true)).toBe(0);
    expect(step(0, 3, false)).toBe(2);
    expect(step(1, 3, false)).toBe(0);
    expect(step(0, 1, true)).toBe(0);
    expect(step(0, 1, false)).toBe(0);
    expect(step(5, 0, true)).toBe(0);
    expect(step(5, 0, false)).toBe(0);
    // A selection beyond the end (the list became shorter) counts as the last item.
    expect(step(9, 3, true)).toBe(0);
    expect(step(9, 3, false)).toBe(1);
  });

  it('page keys stop at the ends', () => {
    expect(page(0, 20, true, 8)).toBe(8);
    expect(page(15, 20, true, 8)).toBe(19);
    expect(page(3, 20, false, 8)).toBe(0);
    expect(page(12, 20, false, 8)).toBe(4);
    expect(page(0, 0, true, 8)).toBe(0);
  });

  it('recent list moves a repeat to the front and keeps a maximum', () => {
    const list = ['a', 'b', 'c'];
    expect(pushRecent(list, 'c', 8)).toEqual(['c', 'a', 'b']);
    expect(pushRecent(list, 'd', 3)).toEqual(['d', 'a', 'b']);
    expect(pushRecent([], 'x', 3)).toEqual(['x']);
  });

  it('recent ids of removed items are dropped', () => {
    const entries = runEntries(sampleRuns());
    const ids = ['gone', 'r3', 'r1', 'gone-too'];
    const [indexes, kept] = resolveRecent(entries, ids);
    expect(indexes).toEqual([2, 0]);
    expect(kept).toEqual(['r3', 'r1']);
    const [none, keptNone] = resolveRecent([], ids);
    expect(none.length === 0 && keptNone.length === 0).toBe(true);
  });

  it('stored lists survive bad text', () => {
    const list = ['a b', 'q"x'];
    expect(decodeList(encodeList(list))).toEqual(list);
    expect(decodeList('not json')).toEqual([]);
    expect(decodeList('{"a":1}')).toEqual([]);
    expect(decodeList('[1,2]')).toEqual([]);
    expect(decodeList('')).toEqual([]);
  });

  it('stored sort and group names must belong to the kind', () => {
    expect(parseSort('runs', 'sharpe')).toBe('sharpe');
    expect(parseSort('strategies', 'sharpe')).toBeUndefined();
    expect(parseGroup('strategies', 'source')).toBe('source');
    expect(parseGroup('runs', 'source')).toBeUndefined();
    expect(parseGroup('runs', 'bad')).toBeUndefined();
    for (const kind of ['runs', 'strategies'] as const) {
      for (const sort of kindSorts(kind)) expect(parseSort(kind, sortKey(sort))).toBe(sort);
      for (const group of kindGroups(kind)) expect(parseGroup(kind, groupKey(group))).toBe(group);
    }
  });

  // ---- strategies ----

  function strategy(id: string, name: string, module: string, source: StrategySource): StrategyInfo {
    return {
      id,
      name,
      module,
      source,
      file: `/strategies/${module}.py`,
      description: 'Trades the cross.',
      params: [],
    };
  }

  function strategyList(): StrategyList {
    return {
      strategies: [
        strategy(EMA, 'EMACross', 'pkg.ema_cross', 'builtin'),
        strategy(BOLL, 'Boll', 'mean_reversion', 'folder'),
        strategy('fresh:Fresh', 'Fresh', 'fresh', 'folder'),
      ],
      issues: [{ module: 'ml_signal', message: 'ModuleNotFoundError: sklearn\nsecond line' }],
    };
  }

  it('strategies take instruments, timeframes and dates from their runs', () => {
    const entries = strategyEntries(strategyList(), sampleRuns());
    expect(entries.length).toBe(4);
    const ema = entries[0];
    expect(ema.runs).toBe(2);
    expect(entryTags(ema, 'instrument')).toEqual(['EUR/USD.SIM', 'XAU/USD.SIM']);
    expect(entryTags(ema, 'timeframe')).toEqual(['1m', UNKNOWN]);
    expect(ema.at).toBe(at(2026, 11, 5, 9, 0, 0));
    // Only the completed run has a return.
    expect(ema.ret).toBe(0.25);
    expect(ema.cells[0].text).toBe('2');
    expect(ema.cells[2].text).toBe('+25.0%');
    expect(ema.when).toBe('Last run 2026-11-05');
    const boll = entries[1];
    expect(boll.ret).toBe(-0.04);
    expect(boll.cells[2].polarity).toBe('negative');
  });

  it('a strategy without runs still appears and run filters exclude it', () => {
    const entries = strategyEntries(strategyList(), sampleRuns());
    const fresh = entries[2];
    expect(fresh.runs).toBe(0);
    expect(fresh.at).toBeUndefined();
    expect(fresh.when).toBe('No runs yet');
    expect(fresh.cells[2].text).toBe(DASH);
    const hits = allHits(entries);
    const none = emptyFilters();
    const total = (f: Filters) =>
      buildListing(entries, hits, f, listOptions('relevance', 'none', 'strategies', now(), 10)).total;
    expect(total(none)).toBe(4);
    const f = toggled(['instrument', 'XAU/USD.SIM']);
    expect(total(f)).toBe(1);
    expect(hiddenWithoutRuns(entries, hits, f, now())).toBe(1);
    const dated: Filters = { ...emptyFilters(), date: { type: 'last30' } };
    expect(total(dated)).toBe(2);
    expect(hiddenWithoutRuns(entries, hits, dated, now())).toBe(1);
    // No run filter: nothing is hidden for this reason.
    expect(hiddenWithoutRuns(entries, hits, none, now())).toBe(0);
    // A filter that is not about run data does not hide it either.
    const source = toggled(['source', 'folder']);
    expect(hiddenWithoutRuns(entries, hits, source, now())).toBe(0);
    // The file that fails to load has no source.
    expect(total(source)).toBe(2);
  });

  it('a file that fails to load is an entry with a bad status', () => {
    const entries = strategyEntries(strategyList(), sampleRuns());
    const issue = entries[3];
    expect(issue.issue).toBe(true);
    expect(issue.id).toBe('issue:ml_signal');
    expect(issue.mark).toBe('bad');
    expect(issue.subtitle).toBe('ModuleNotFoundError: sklearn');
    expect(issue.note).toContain('second line');
    const hits = allHits(entries);
    const f = toggled(['status', 'load_error']);
    const listing = buildListing(entries, hits, f, listOptions('relevance', 'none', 'strategies', now(), 10));
    expect(listing.total).toBe(1);
    expect(valueLabel('status', 'load_error')).toBe('Load error');
    // A search for the error text finds it.
    expect(textHits(entries, 'sklearn').length).toBe(1);
  });

  it('strategy sorts use run data', () => {
    const entries = strategyEntries(strategyList(), sampleRuns());
    const hits = allHits(entries);
    const by = (sort: Sort) => order(entries, hits, emptyFilters(), sort, 'none', 'strategies', 10);
    expect(by('runs')).toEqual([0, 1, 2, 3]);
    expect(by('return')).toEqual([0, 1, 2, 3]);
    // Newest: the strategies with a date first, the others last.
    expect(by('newest')).toEqual([0, 1, 2, 3]);
    expect(by('oldest')).toEqual([1, 0, 2, 3]);
  });

  it('strategy groups by source and by last run', () => {
    const entries = strategyEntries(strategyList(), sampleRuns());
    const hits = allHits(entries);
    const by = (group: Group) =>
      buildListing(entries, hits, emptyFilters(), listOptions('relevance', group, 'strategies', now(), 10)).sections.map(
        (s) => [s.label, s.items.length],
      );
    expect(by('source')).toEqual([
      ['Built-in', 1],
      ['User folder', 2],
      ['Other', 1],
    ]);
    const dates = by('date');
    expect(dates.at(-1)![0]).toBe('No runs yet');
    expect(dates.at(-1)![1]).toBe(2);
  });

  it('two classes with the same name show the full id', () => {
    const runs = sampleRuns();
    runs.push(run('r4', 'Other', 'other.pkg:EMACross', 'XAU/USD.SIM', '1m', at(2026, 11, 5, 8, 0, 0), 'completed'));
    const entries = runEntries(runs);
    const hits = allHits(entries);
    const options = facetOptions(entries, hits, emptyFilters(), 'strategy', now());
    const labels = options.map((o) => o.label);
    expect(labels).toContain('pkg.ema_cross:EMACross');
    expect(labels).toContain('other.pkg:EMACross');
    expect(labels).toContain('Boll');
  });

  it('thousands of entries search in one pass', () => {
    const runs: RunRecord[] = Array.from({ length: 5000 }, (_, i) =>
      run(
        `id${i}`,
        `Sweep run ${i} fast ${i % 17} slow ${i % 29}`,
        EMA,
        i % 2 === 0 ? 'XAU/USD.SIM' : 'EUR/USD.SIM',
        '1m',
        at(2026, 1, 1, 0, 0, 0) + i * MINUTE,
        'completed',
      ),
    );
    const entries = runEntries(runs);
    const hits = textHits(entries, 'swp fast 12');
    expect(hits.length).toBeGreaterThan(0);
    const listing = buildListing(entries, hits, emptyFilters(), listOptions('relevance', 'none', 'runs', now(), PAGE_SIZE));
    expect(listing.shown).toBe(Math.min(PAGE_SIZE, hits.length));
    expect(listing.total).toBe(hits.length);
  });
});

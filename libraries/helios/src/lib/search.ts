/**
 * Search over runs and strategies: the pure logic of the search modal. Port of `src/search.rs`.
 *
 * The modal shows a list of `Entry` values. This module builds the entries from runs and
 * strategies, matches the text, applies the filters, sorts, groups, and keeps the list of
 * recent items. It has no UI code.
 *
 * All dates are UTC, like every other date in the UI.
 *
 * Porting conventions:
 * - Rust enums are string-literal unions (`Kind`, `Facet`, `Sort`, `Group`, `Mark`, `Polarity`,
 *   `Bucket`). Their `impl` methods are exported functions named `<type><Method>`
 *   (`kindKey(kind)`, `facetLabel(facet)`, `sortLabel(sort, kind)`, ...).
 * - `DateFilter` is a discriminated union on `type`. A chrono `NaiveDate` is a `Timestamp` at
 *   midnight UTC of the day.
 * - `Filters` is immutable: `toggleFilter` and `clearFacet` return a new value, so the type fits
 *   a signal. Rust mutates in place.
 * - `Option<T>` is `T | undefined`. `usize` arithmetic that could underflow uses `Math.max(0, ...)`.
 */
import type { RunRecord, RunStatus, StrategyInfo, StrategyList, Timestamp } from '../domain';
import * as fmt from './fmt';
import { fuzzyMatch } from './fuzzy';

const DAY_MS = 86_400_000;

/** Tag value of a run whose bar type has an unknown timeframe. */
export const UNKNOWN = 'unknown';
/** Largest number of recent items and of recent searches that the modal keeps. */
export const MAX_RECENT = 8;
/** Number of results that the modal shows first. "Show more" adds the same number. */
export const PAGE_SIZE = 100;

/** Compares two strings by code unit order (Rust `str::cmp`). */
const cmpStr = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Compares two numbers. */
const cmpNum = (a: number, b: number): number => (a < b ? -1 : a > b ? 1 : 0);

// ---- kinds, facets, sorts and groups ----

/** What the modal searches: the runs of the Results view or the strategies of the Strategies view. */
export type Kind = 'runs' | 'strategies';

/** All kinds. */
export const KINDS: readonly Kind[] = ['runs', 'strategies'];

/** A filter dimension: strategy id of a run, source, instrument id, timeframe label, run or load status. */
export type Facet = 'strategy' | 'source' | 'instrument' | 'timeframe' | 'status';

/** All facets, in the order of `Entry.tags`. */
export const FACETS: readonly Facet[] = ['strategy', 'source', 'instrument', 'timeframe', 'status'];

/** Number of facets. */
export const FACET_COUNT = 5;

/** Order of the results. */
export type Sort = 'relevance' | 'newest' | 'oldest' | 'name' | 'return' | 'sharpe' | 'drawdown' | 'runs';

/** Grouping of the results. `date` groups by today, yesterday and so on. */
export type Group = 'none' | 'strategy' | 'source' | 'instrument' | 'timeframe' | 'status' | 'date';

/** Short name of a kind for storage keys and element ids. */
export const kindKey = (kind: Kind): string => kind;

/** Name of the items, in plural. */
export const kindPlural = (kind: Kind): string => kindKey(kind);

/** Name of one item. */
export const kindSingular = (kind: Kind): string => (kind === 'runs' ? 'run' : 'strategy');

const RUN_FACETS: readonly Facet[] = ['strategy', 'instrument', 'timeframe', 'status'];
const STRATEGY_FACETS: readonly Facet[] = ['source', 'instrument', 'timeframe', 'status'];

/** Filters that the modal offers, in order. Every kind also has the date filter. */
export const kindFacets = (kind: Kind): readonly Facet[] => (kind === 'runs' ? RUN_FACETS : STRATEGY_FACETS);

const RUN_SORTS: readonly Sort[] = ['relevance', 'newest', 'oldest', 'name', 'return', 'sharpe', 'drawdown'];
const STRATEGY_SORTS: readonly Sort[] = ['relevance', 'name', 'newest', 'oldest', 'runs', 'return'];

/** Sort orders that the modal offers, in order. */
export const kindSorts = (kind: Kind): readonly Sort[] => (kind === 'runs' ? RUN_SORTS : STRATEGY_SORTS);

const RUN_GROUPS: readonly Group[] = ['none', 'strategy', 'instrument', 'timeframe', 'status', 'date'];
const STRATEGY_GROUPS: readonly Group[] = ['none', 'source', 'status', 'date'];

/** Groupings that the modal offers, in order. */
export const kindGroups = (kind: Kind): readonly Group[] => (kind === 'runs' ? RUN_GROUPS : STRATEGY_GROUPS);

/** Labels of the three number columns of a row. */
export const kindColumns = (kind: Kind): [string, string, string] =>
  kind === 'runs' ? ['Return', 'Sharpe', 'Max DD'] : ['Runs', 'Params', 'Best return'];

/** Position of a facet in `Entry.tags` and in `Filters.selected`. */
export const facetIndex = (facet: Facet): number => FACETS.indexOf(facet);

/** Label of the filter. */
export function facetLabel(facet: Facet): string {
  switch (facet) {
    case 'strategy':
      return 'Strategy';
    case 'source':
      return 'Source';
    case 'instrument':
      return 'Instrument';
    case 'timeframe':
      return 'Timeframe';
    case 'status':
      return 'Status';
  }
}

/** Short name of the filter for element ids. */
export const facetKey = (facet: Facet): string => facet;

/** Label in the sort menu. */
export function sortLabel(sort: Sort, kind: Kind): string {
  const runs = kind === 'runs';
  switch (sort) {
    case 'relevance':
      return 'Best match';
    case 'newest':
      return runs ? 'Newest first' : 'Last run, newest';
    case 'oldest':
      return runs ? 'Oldest first' : 'Last run, oldest';
    case 'name':
      return 'Name, A to Z';
    case 'return':
      return runs ? 'Highest return' : 'Best return';
    case 'sharpe':
      return 'Highest Sharpe';
    case 'drawdown':
      return 'Smallest drawdown';
    case 'runs':
      return 'Most runs';
  }
}

/** Name of a sort for storage. */
export const sortKey = (sort: Sort): string => sort;

/** Reads a stored sort name. Returns `undefined` when the kind does not offer the sort. */
export const parseSort = (kind: Kind, text: string): Sort | undefined =>
  kindSorts(kind).find((s) => sortKey(s) === text);

/** Label in the group menu. */
export function groupLabel(group: Group, kind: Kind): string {
  switch (group) {
    case 'none':
      return 'No grouping';
    case 'strategy':
      return 'Strategy';
    case 'source':
      return 'Source';
    case 'instrument':
      return 'Instrument';
    case 'timeframe':
      return 'Timeframe';
    case 'status':
      return 'Status';
    case 'date':
      return kind === 'runs' ? 'Date' : 'Last run';
  }
}

/** Name of a grouping for storage. */
export const groupKey = (group: Group): string => group;

/** Reads a stored grouping name. Returns `undefined` when the kind does not offer the grouping. */
export const parseGroup = (kind: Kind, text: string): Group | undefined =>
  kindGroups(kind).find((g) => groupKey(g) === text);

/** The facet that a grouping uses. `undefined` for `none` and `date`. */
function groupFacet(group: Group): Facet | undefined {
  switch (group) {
    case 'strategy':
    case 'source':
    case 'instrument':
    case 'timeframe':
    case 'status':
      return group;
    case 'none':
    case 'date':
      return undefined;
  }
}

// ---- entries ----

/** Health mark of a row. */
export type Mark =
  /** The run completed, or the strategy loads. */
  | 'good'
  /** The run failed, or the strategy does not load. */
  | 'bad'
  /** The run is working. */
  | 'active'
  /** The run waits. */
  | 'idle'
  /** The run stopped on request. */
  | 'warn';

/** Sign of a number. The UI maps it to the profit and loss colors. */
export type Polarity = 'positive' | 'negative' | 'neutral';

/** One number cell of a row. */
export interface Cell {
  /** Formatted text. */
  text: string;
  /** Color role. */
  polarity: Polarity;
}

const plainCell = (text: string): Cell => ({ text, polarity: 'neutral' });

const missingCell = (): Cell => plainCell(fmt.DASH);

function sign(value: number): Polarity {
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'neutral';
}

const signedPctCell = (value: number | undefined): Cell =>
  value === undefined ? missingCell() : { text: fmt.signedPct(value, 1), polarity: sign(value) };

/** One searchable item: a run, a strategy or a strategy file that failed to load. */
export interface Entry {
  /** Run id, strategy id, or `issue:` and the module of a file that failed to load. */
  id: string;
  /** Main text. The search matches it first. */
  title: string;
  /** Second line. */
  subtitle: string;
  /** Text that the search matches but the row does not show. */
  hidden: string;
  /** Filter values, by facet. Has `FACET_COUNT` lists, in the order of `FACETS`. */
  tags: string[][];
  /** Date of the run, or date of the last run of a strategy. `undefined` for a strategy without runs. */
  at: Timestamp | undefined;
  /** Text of the date column. */
  when: string;
  /** Health mark. */
  mark: Mark;
  /** Text of the mark. */
  statusText: string;
  /** The three number columns, see `kindColumns`. */
  cells: [Cell, Cell, Cell];
  /** Return of the run, or best return of the strategy. For sorting. */
  ret: number | undefined;
  /** Sharpe ratio of the run. For sorting. */
  sharpe: number | undefined;
  /** Maximum drawdown of the run. For sorting. */
  drawdown: number | undefined;
  /** Number of runs of a strategy. For sorting. */
  runs: number;
  /** Facts for the preview pane: label and value. */
  facts: [string, string][];
  /** Error text for the preview pane. */
  note: string | undefined;
  /** `true` for a file that failed to load. */
  issue: boolean;
}

/** Returns the filter values of a facet. */
export const entryTags = (entry: Entry, facet: Facet): string[] => entry.tags[facetIndex(facet)];

/** Returns the class name of a strategy id, for example `EMACross`. */
export const className = (strategyId: string): string => strategyId.slice(strategyId.lastIndexOf(':') + 1);

function markOf(status: RunStatus): Mark {
  switch (status) {
    case 'completed':
      return 'good';
    case 'failed':
      return 'bad';
    case 'starting':
    case 'running':
    case 'cancelling':
      return 'active';
    case 'queued':
      return 'idle';
    case 'cancelled':
      return 'warn';
  }
}

function capitalize(input: string): string {
  const chars = [...input.replaceAll('_', ' ')];
  if (chars.length === 0) return '';
  return chars[0].toUpperCase() + chars.slice(1).join('');
}

/** Builds the entries of the runs. The order of the input is the order of the output. */
export const runEntries = (runs: readonly RunRecord[]): Entry[] => runs.map(runEntry);

function runEntry(run: RunRecord): Entry {
  const cls = className(run.categories.strategy);
  const timeframe = run.categories.timeframe ?? UNKNOWN;
  const timeframeText = run.categories.timeframe ?? 'no timeframe';
  const summary = run.summary;
  const status: string = run.status;
  const facts: [string, string][] = [
    ['Status', capitalize(status)],
    ['Strategy', cls],
    ['Instrument', run.categories.instrument],
    ['Timeframe', timeframeText],
    ['Period', `${fmt.date(run.config.start_at)} to ${fmt.endDate(run.config.end_at)}`],
    ['Created', fmt.datetime(run.created_at)],
  ];
  if (summary) {
    facts.push(['Profit and loss', `${fmt.signed(summary.total_pnl, 2)} ${summary.currency}`]);
    facts.push(['Win rate', fmt.optPct(summary.win_rate, 1)]);
    facts.push(['Profit factor', fmt.optNum(summary.profit_factor, 2)]);
    facts.push(['Sortino', fmt.optNum(summary.sortino_ratio, 2)]);
    facts.push(['Positions', fmt.count(summary.total_positions)]);
  }
  const hidden = `${fmt.date(run.created_at)} ${run.id} ${run.categories.strategy}`;
  return {
    id: run.id,
    title: run.name,
    subtitle: `${cls} · ${run.categories.instrument} · ${timeframeText}`,
    hidden,
    tags: [[run.categories.strategy], [], [run.categories.instrument], [timeframe], [status]],
    at: run.created_at,
    when: fmt.datetime(run.created_at),
    mark: markOf(run.status),
    statusText: capitalize(status),
    cells: [
      signedPctCell(summary?.total_return),
      summary ? plainCell(fmt.optNum(summary.sharpe_ratio, 2)) : missingCell(),
      summary
        ? { text: fmt.pct(summary.max_drawdown, 1), polarity: summary.max_drawdown < 0 ? 'negative' : 'neutral' }
        : missingCell(),
    ],
    ret: summary?.total_return,
    sharpe: summary?.sharpe_ratio ?? undefined,
    drawdown: summary?.max_drawdown,
    runs: 0,
    facts,
    note: run.error?.message,
    issue: false,
  };
}

/** Run data of one strategy. */
interface History {
  runs: number;
  last: Timestamp | undefined;
  best: number | undefined;
  instruments: Set<string>;
  timeframes: Set<string>;
}

const newHistory = (): History => ({
  runs: 0,
  last: undefined,
  best: undefined,
  instruments: new Set(),
  timeframes: new Set(),
});

/** The values of a set in byte order (Rust `BTreeSet` iteration order). */
const sortedValues = (set: ReadonlySet<string>): string[] => [...set].sort(cmpStr);

/** Rust `f64::max`: a NaN side is ignored. */
const maxNum = (a: number, b: number): number => (Number.isNaN(a) ? b : Number.isNaN(b) ? a : Math.max(a, b));

/**
 * Builds the entries of the strategies from the strategy list and the run history.
 *
 * A strategy has no instrument, timeframe or date of its own. The entry takes them from the
 * runs of the strategy. A strategy without runs has none of them, so a filter on run data
 * excludes it. Each file that failed to load is an entry too. The order is the order of the
 * list, then the files that failed.
 */
export function strategyEntries(list: StrategyList, runs: readonly RunRecord[]): Entry[] {
  const history = new Map<string, History>();
  for (const run of runs) {
    let h = history.get(run.categories.strategy);
    if (!h) {
      h = newHistory();
      history.set(run.categories.strategy, h);
    }
    h.runs += 1;
    h.last = h.last === undefined ? run.created_at : Math.max(h.last, run.created_at);
    if (run.summary && run.status === 'completed') {
      h.best = h.best === undefined ? run.summary.total_return : maxNum(h.best, run.summary.total_return);
    }
    h.instruments.add(run.categories.instrument);
    h.timeframes.add(run.categories.timeframe ?? UNKNOWN);
  }
  const entries: Entry[] = list.strategies.map((info) => strategyEntry(info, history.get(info.id)));
  for (const issue of list.issues) {
    const lines = issue.message.split('\n');
    // Rust `lines()` drops the `\r` of a `\r\n` line end.
    const firstLine = lines.length > 1 ? lines[0].replace(/\r$/, '') : lines[0];
    entries.push({
      id: `issue:${issue.module}`,
      title: issue.module,
      subtitle: firstLine,
      hidden: 'load error failed',
      tags: [[], [], [], [], ['load_error']],
      at: undefined,
      when: 'Cannot load',
      mark: 'bad',
      statusText: 'Load error',
      cells: [missingCell(), missingCell(), missingCell()],
      ret: undefined,
      sharpe: undefined,
      drawdown: undefined,
      runs: 0,
      facts: [
        ['Status', 'Load error'],
        ['Module', issue.module],
      ],
      note: issue.message,
      issue: true,
    });
  }
  return entries;
}

function strategyEntry(info: StrategyInfo, history: History | undefined): Entry {
  const shownParams = info.params.filter((p) => !p.auto_filled).length;
  const source = info.source === 'builtin' ? 'builtin' : 'folder';
  const file = info.file ?? '';
  const base = file.slice(Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\')) + 1);
  const h = history ?? newHistory();
  const instruments = sortedValues(h.instruments);
  const timeframes = sortedValues(h.timeframes);
  const facts: [string, string][] = [
    ['Status', 'Loaded'],
    ['Source', sourceLabel(source)],
    ['Module', info.module],
    ['File', info.file ?? 'No file'],
    ['Parameters', String(shownParams)],
    ['Runs', String(h.runs)],
    ['Last run', h.last === undefined ? 'No runs' : fmt.datetime(h.last)],
  ];
  if (h.best !== undefined) facts.push(['Best return', fmt.signedPct(h.best, 1)]);
  if (instruments.length > 0) {
    facts.push(['Instruments', instruments.join(', ')]);
    facts.push(['Timeframes', timeframes.join(', ')]);
  }
  return {
    id: info.id,
    title: info.name,
    subtitle: base === '' ? info.module : base,
    hidden: `${info.module} ${file} ${info.description ?? ''}`,
    tags: [[], [source], instruments, timeframes, ['loaded']],
    at: h.last,
    when: h.last === undefined ? 'No runs yet' : `Last run ${fmt.date(h.last)}`,
    mark: 'good',
    statusText: 'Loaded',
    cells: [plainCell(String(h.runs)), plainCell(String(shownParams)), signedPctCell(h.best)],
    ret: h.best,
    sharpe: undefined,
    drawdown: undefined,
    runs: h.runs,
    facts,
    note: info.description ?? undefined,
    issue: false,
  };
}

function sourceLabel(value: string): string {
  return value === 'builtin' ? 'Built-in' : 'User folder';
}

// ---- text search ----

/** A matching entry with the matched characters, for the highlight. */
export interface Hit {
  /** Index of the entry in the entry list. */
  index: number;
  /** Higher is better. */
  score: number;
  /** Matched char positions in the title. */
  titlePos: number[];
  /** Matched char positions in the subtitle. */
  subPos: number[];
}

interface FieldMatch {
  score: number;
  positions: number[];
}

/** Lowercase form of one char: the first char of its lowercase mapping. */
const lower = (c: string): string => [...c.toLowerCase()][0] ?? c;

const ALPHANUMERIC = /[\p{Alphabetic}\p{N}]/u;

/** A word of the query with its lowercase chars. */
interface Token {
  text: string;
  chars: string[];
}

/** Finds `token` as a whole piece of the text. Prefers a match at the start of a word. */
function substringMatch(token: readonly string[], text: readonly string[]): FieldMatch | undefined {
  if (token.length === 0 || token.length > text.length) return undefined;
  let best: [number, number] | undefined;
  for (let start = 0; start <= text.length - token.length; start++) {
    let all = true;
    for (let i = 0; i < token.length; i++) {
      if (lower(text[start + i]) !== token[i]) {
        all = false;
        break;
      }
    }
    if (!all) continue;
    let score = 100;
    if (start === 0) score += 5;
    if (start === 0 || !ALPHANUMERIC.test(text[start - 1])) score += 10;
    if (best === undefined || score > best[0]) best = [score, start];
  }
  if (best === undefined) return undefined;
  const [score, start] = best;
  return { score, positions: Array.from({ length: token.length }, (_, i) => start + i) };
}

/** Returns `true` when the chars of `token` appear in `text` in order. */
function isSubsequence(token: readonly string[], text: readonly string[]): boolean {
  let next = 0;
  for (const c of text) {
    if (next < token.length && lower(c) === token[next]) next += 1;
  }
  return next === token.length;
}

/**
 * Matches one token in one text: a whole piece first, then a fuzzy match.
 *
 * A fuzzy match must be tight. The characters of the token may not spread over the text.
 */
function matchField(token: Token, text: string): FieldMatch | undefined {
  const chars = [...text];
  const found = substringMatch(token.chars, chars);
  if (found) return found;
  if (!isSubsequence(token.chars, chars)) return undefined;
  const fuzzy = fuzzyMatch(token.text, text);
  if (!fuzzy || fuzzy.positions.length === 0) return undefined;
  const first = fuzzy.positions[0];
  const last = fuzzy.positions[fuzzy.positions.length - 1];
  const spread = last - first + 1 - fuzzy.positions.length;
  if (spread > 4 + 2 * token.chars.length) return undefined;
  return { score: fuzzy.score, positions: fuzzy.positions };
}

/** Unicode `White_Space` chars (Rust `char::is_whitespace`), one or more. */
const WHITESPACE = /[\t-\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/;

/** Sorts numbers ascending and removes duplicates. */
const sortedUnique = (values: number[]): number[] =>
  values.sort((a, b) => a - b).filter((v, i, all) => i === 0 || v !== all[i - 1]);

/**
 * Matches the entries against a query and returns the hits, best first.
 *
 * The query is split on spaces. Each word must match the title, the subtitle or the hidden
 * text of the entry. The title counts most. An empty query matches all entries in their order.
 */
export function textHits(entries: readonly Entry[], query: string): Hit[] {
  const tokens: Token[] = query
    .split(WHITESPACE)
    .filter((text) => text !== '')
    .map((text) => ({ text, chars: [...text].map(lower) }));
  const hits: Hit[] = [];
  entries.forEach((entry, index) => {
    const hit: Hit = { index, score: 0, titlePos: [], subPos: [] };
    for (const token of tokens) {
      const inTitle = matchField(token, entry.title);
      if (inTitle) {
        hit.score += inTitle.score + 30;
        hit.titlePos.push(...inTitle.positions);
        continue;
      }
      const inSubtitle = matchField(token, entry.subtitle);
      if (inSubtitle) {
        hit.score += inSubtitle.score;
        hit.subPos.push(...inSubtitle.positions);
        continue;
      }
      const inHidden = matchField(token, entry.hidden);
      if (inHidden) {
        hit.score += inHidden.score - 20;
        continue;
      }
      return;
    }
    hit.titlePos = sortedUnique(hit.titlePos);
    hit.subPos = sortedUnique(hit.subPos);
    hits.push(hit);
  });
  if (tokens.length > 0) hits.sort((a, b) => b.score - a.score || a.index - b.index);
  return hits;
}

/** Splits a text into pieces for the highlight. The flag is `true` for a matched piece. */
export function segments(text: string, positions: readonly number[]): [string, boolean][] {
  const marked = new Set(positions);
  const out: [string, boolean][] = [];
  let i = 0;
  for (const ch of text) {
    const matched = marked.has(i);
    const lastPiece = out[out.length - 1];
    if (lastPiece && lastPiece[1] === matched) lastPiece[0] += ch;
    else out.push([ch, matched]);
    i += 1;
  }
  return out;
}

// ---- filters ----

/**
 * The date filter. `custom` holds whole days from `from` to `to`, both included, as midnight UTC
 * timestamps. A side can be open.
 */
export type DateFilter =
  /** No date filter. */
  | { type: 'all' }
  /** The current UTC day. */
  | { type: 'today' }
  /** The current day and the six days before. */
  | { type: 'last7' }
  /** The current day and the 29 days before. */
  | { type: 'last30' }
  /** Whole days from the first to the last date, both included. */
  | { type: 'custom'; from?: Timestamp; to?: Timestamp };

/** The date filter that lets every date pass. */
export const DATE_ALL: DateFilter = { type: 'all' };

/** Label for the chip and the menu. */
export function dateFilterLabel(filter: DateFilter): string {
  switch (filter.type) {
    case 'all':
      return 'All time';
    case 'today':
      return 'Today';
    case 'last7':
      return 'Last 7 days';
    case 'last30':
      return 'Last 30 days';
    case 'custom': {
      const { from, to } = filter;
      if (from !== undefined && to !== undefined) return `${fmt.date(from)} to ${fmt.date(to)}`;
      if (from !== undefined) return `From ${fmt.date(from)}`;
      if (to !== undefined) return `Until ${fmt.date(to)}`;
      return 'Custom range';
    }
  }
}

/** Returns `true` when the filter lets every date pass. */
export const dateFilterIsAll = (filter: DateFilter): boolean =>
  filter.type === 'all' || (filter.type === 'custom' && filter.from === undefined && filter.to === undefined);

/** Returns the bounds of the filter: first time included, first time excluded. */
export function dateFilterBounds(filter: DateFilter, now: Timestamp): [Timestamp | undefined, Timestamp | undefined] {
  const today = fmt.dayFloor(now);
  switch (filter.type) {
    case 'all':
      return [undefined, undefined];
    case 'today':
      return [today, undefined];
    case 'last7':
      return [today - 6 * DAY_MS, undefined];
    case 'last30':
      return [today - 29 * DAY_MS, undefined];
    case 'custom': {
      let from = filter.from === undefined ? undefined : fmt.dayFloor(filter.from);
      let to = filter.to === undefined ? undefined : fmt.dayFloor(filter.to);
      // A reversed range counts as the same range the other way round.
      if (from !== undefined && to !== undefined && from > to) [from, to] = [to, from];
      return [from, to === undefined ? undefined : to + DAY_MS];
    }
  }
}

/** Returns `true` when the date passes. A missing date passes only when the filter is open. */
export function dateFilterAccepts(filter: DateFilter, at: Timestamp | undefined, now: Timestamp): boolean {
  if (dateFilterIsAll(filter)) return true;
  if (at === undefined) return false;
  const [from, before] = dateFilterBounds(filter, now);
  return (from === undefined || at >= from) && (before === undefined || at < before);
}

/** The filters of the modal: the selected values of each facet, and the date filter. */
export interface Filters {
  /** Selected values, by facet, in the order of `FACETS`. */
  readonly selected: readonly ReadonlySet<string>[];
  /** The date filter. */
  readonly date: DateFilter;
}

/** Returns filters with nothing selected. */
export const emptyFilters = (): Filters => ({
  selected: FACETS.map(() => new Set<string>()),
  date: DATE_ALL,
});

/** The selected values of a facet. */
export const filterValues = (filters: Filters, facet: Facet): ReadonlySet<string> =>
  filters.selected[facetIndex(facet)];

/** Returns filters with a value selected, or removed when it is selected. */
export function toggleFilter(filters: Filters, facet: Facet, value: string): Filters {
  const index = facetIndex(facet);
  const set = new Set(filters.selected[index]);
  if (!set.delete(value)) set.add(value);
  return { ...filters, selected: filters.selected.map((s, i) => (i === index ? set : s)) };
}

/** Returns filters without the selection of one facet. */
export const clearFacet = (filters: Filters, facet: Facet): Filters => ({
  ...filters,
  selected: filters.selected.map((s, i) => (i === facetIndex(facet) ? new Set<string>() : s)),
});

/** Returns `true` when no filter is active. */
export const filtersIsEmpty = (filters: Filters): boolean =>
  filters.selected.every((s) => s.size === 0) && dateFilterIsAll(filters.date);

/** Number of active filters. A facet with values counts as one. */
export const activeCount = (filters: Filters): number =>
  filters.selected.filter((s) => s.size > 0).length + (dateFilterIsAll(filters.date) ? 0 : 1);

/**
 * Returns `true` when the entry passes. A facet passes when the entry has one of its
 * selected values. All facets must pass. `skip` leaves one facet out.
 */
export function filtersAccept(filters: Filters, entry: Entry, now: Timestamp, skip?: Facet): boolean {
  const skipIndex = skip === undefined ? -1 : facetIndex(skip);
  const facetsPass = filters.selected.every(
    (wanted, i) => wanted.size === 0 || skipIndex === i || entry.tags[i].some((tag) => wanted.has(tag)),
  );
  return facetsPass && dateFilterAccepts(filters.date, entry.at, now);
}

/** Returns the label of a filter value. */
export function valueLabel(facet: Facet, value: string): string {
  if ((facet === 'status' || facet === 'timeframe') && value === UNKNOWN) return 'Unknown';
  switch (facet) {
    case 'strategy':
      return className(value);
    case 'source':
      return sourceLabel(value);
    case 'status':
      return capitalize(value);
    case 'instrument':
    case 'timeframe':
      return value;
  }
}

/** One value of a filter with its label and the number of results it gives. */
export interface FacetOption {
  /** Value in the tags. */
  value: string;
  /** Label for the menu. */
  label: string;
  /** Number of entries with this value among the entries that pass the other filters. */
  count: number;
  /** `true` when the filter selects the value. */
  selected: boolean;
}

/**
 * Lists the values of one facet with counts.
 *
 * A count answers: how many results would the list have if the user chose this value? So the
 * count follows the text hits and all filters except this facet. A selected value with no
 * result stays in the list with count 0, so that the user can remove it. The list is in order
 * of count, then label.
 */
export function facetOptions(
  entries: readonly Entry[],
  hits: readonly Hit[],
  filters: Filters,
  facet: Facet,
  now: Timestamp,
): FacetOption[] {
  const counts = new Map<string, number>();
  for (const hit of hits) {
    const entry = entries[hit.index];
    if (!filtersAccept(filters, entry, now, facet)) continue;
    for (const tag of entryTags(entry, facet)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const selected = filterValues(filters, facet);
  for (const value of selected) {
    if (!counts.has(value)) counts.set(value, 0);
  }
  const options: FacetOption[] = [...counts.keys()].sort(cmpStr).map((value) => ({
    value,
    label: valueLabel(facet, value),
    count: counts.get(value) ?? 0,
    selected: selected.has(value),
  }));
  // Two strategy classes can share a name. Then the full id tells them apart.
  const seen = new Map<string, number>();
  for (const option of options) seen.set(option.label, (seen.get(option.label) ?? 0) + 1);
  for (const option of options) {
    if ((seen.get(option.label) ?? 0) > 1) option.label = option.value;
  }
  options.sort((a, b) => b.count - a.count || cmpStr(a.label, b.label));
  return options;
}

/** Counts of the date presets, in the order All, Today, Last 7, Last 30. */
export function dateCounts(
  entries: readonly Entry[],
  hits: readonly Hit[],
  filters: Filters,
  now: Timestamp,
): [number, number, number, number] {
  const presets: DateFilter[] = [DATE_ALL, { type: 'today' }, { type: 'last7' }, { type: 'last30' }];
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  const others: Filters = { ...filters, date: DATE_ALL };
  for (const hit of hits) {
    const entry = entries[hit.index];
    if (!filtersAccept(others, entry, now)) continue;
    presets.forEach((preset, i) => {
      if (dateFilterAccepts(preset, entry.at, now)) counts[i] += 1;
    });
  }
  return counts;
}

/**
 * Counts the entries without run data that the run filters hide.
 *
 * Only a strategy can have no run data. The text query still applies to the count.
 */
export function hiddenWithoutRuns(
  entries: readonly Entry[],
  hits: readonly Hit[],
  filters: Filters,
  now: Timestamp,
): number {
  const runFiltersActive =
    !dateFilterIsAll(filters.date) ||
    (['instrument', 'timeframe'] as const).some((f) => filterValues(filters, f).size > 0);
  if (!runFiltersActive) return 0;
  return hits
    .map((h) => entries[h.index])
    .filter((e) => e.runs === 0 && !e.issue && e.at === undefined && !filtersAccept(filters, e, now))
    .length;
}

// ---- listing ----

/** Group of results with a header. */
export interface Section {
  /** Header text. `undefined` for the flat list. */
  label: string | undefined;
  /** Results of the group, in order. */
  items: Hit[];
}

/** The visible list. */
export interface Listing {
  /** Groups in order. A group is never empty. */
  sections: Section[];
  /** Number of results after the filters. */
  total: number;
  /** Number of results in `sections`. */
  shown: number;
}

/** Returns an empty listing. */
export const emptyListing = (): Listing => ({ sections: [], total: 0, shown: 0 });

/** The results in display order. */
export const listingFlat = (listing: Listing): Hit[] => listing.sections.flatMap((s) => s.items);

/** Returns the result at a display position. */
export const listingItem = (listing: Listing, position: number): Hit | undefined => listingFlat(listing)[position];

/** Compares two optional numbers. A missing value goes last in each direction. */
function compareOpt(a: number | undefined, b: number | undefined, higherFirst: boolean): number {
  if (a !== undefined && b !== undefined) {
    // Rust `partial_cmp(..).unwrap_or(Equal)`: NaN is equal to everything.
    const order = a < b ? -1 : a > b ? 1 : 0;
    return higherFirst ? -order : order;
  }
  if (a !== undefined) return -1;
  if (b !== undefined) return 1;
  return 0;
}

/** Compares two optional dates, `newestFirst` or oldest first. A missing date goes last. */
function compareAt(a: Timestamp | undefined, b: Timestamp | undefined, newestFirst: boolean): number {
  if (a !== undefined && b !== undefined) return newestFirst ? cmpNum(b, a) : cmpNum(a, b);
  if (a !== undefined) return -1;
  if (b !== undefined) return 1;
  return 0;
}

function compareBy(sort: Sort, a: Entry, b: Entry): number {
  switch (sort) {
    case 'relevance':
      return 0;
    case 'newest':
      return compareAt(a.at, b.at, true);
    case 'oldest':
      return compareAt(a.at, b.at, false);
    case 'name':
      return cmpStr(a.title.toLowerCase(), b.title.toLowerCase());
    case 'return':
      return compareOpt(a.ret, b.ret, true);
    case 'sharpe':
      return compareOpt(a.sharpe, b.sharpe, true);
    // The drawdown is zero or negative. The value nearest to zero is the smallest drawdown.
    case 'drawdown':
      return compareOpt(a.drawdown, b.drawdown, true);
    case 'runs':
      return cmpNum(b.runs, a.runs);
  }
}

/** A date bucket for the grouping by date, newest first. */
export type Bucket =
  /** The current day. */
  | 'today'
  /** The day before. */
  | 'yesterday'
  /** The five days before yesterday. */
  | 'last7'
  /** The 22 days before that. */
  | 'last30'
  /** Before that. */
  | 'older'
  /** No date. */
  | 'never';

/** All buckets, newest first. The index is the order of the groups. */
export const BUCKETS: readonly Bucket[] = ['today', 'yesterday', 'last7', 'last30', 'older', 'never'];

/** Header text of a bucket. */
export function bucketLabel(bucket: Bucket, _kind: Kind): string {
  switch (bucket) {
    case 'today':
      return 'Today';
    case 'yesterday':
      return 'Yesterday';
    case 'last7':
      return 'Last 7 days';
    case 'last30':
      return 'Last 30 days';
    case 'older':
      return 'Older';
    case 'never':
      return 'No runs yet';
  }
}

/** Puts a date into a bucket. */
export function bucket(at: Timestamp | undefined, now: Timestamp): Bucket {
  if (at === undefined) return 'never';
  const today = fmt.dayFloor(now);
  if (at >= today) return 'today';
  if (at >= today - DAY_MS) return 'yesterday';
  if (at >= today - 6 * DAY_MS) return 'last7';
  if (at >= today - 29 * DAY_MS) return 'last30';
  return 'older';
}

/** Order and header of the group of an entry. */
function groupKeyOf(entry: Entry, group: Group, kind: Kind, now: Timestamp): [number, string] {
  if (group === 'date') {
    const b = bucket(entry.at, now);
    return [BUCKETS.indexOf(b), bucketLabel(b, kind)];
  }
  const facet = groupFacet(group);
  const tag = facet === undefined ? undefined : entryTags(entry, facet)[0];
  if (facet !== undefined && tag !== undefined) return [0, valueLabel(facet, tag)];
  // An entry with no value goes in the last group.
  return [Number.MAX_SAFE_INTEGER, 'Other'];
}

/** How the list looks: order, grouping and size. */
export interface ListOptions {
  /** Order of the results. */
  sort: Sort;
  /** Grouping of the results. */
  group: Group;
  /** What the list shows. */
  kind: Kind;
  /** The current time, for the date groups. */
  now: Timestamp;
  /** Largest number of results in the list. */
  cap: number;
}

/** Creates the options. */
export const listOptions = (sort: Sort, group: Group, kind: Kind, now: Timestamp, cap: number): ListOptions => ({
  sort,
  group,
  kind,
  now,
  cap,
});

/**
 * Filters, sorts, groups and cuts the hits into the visible list.
 *
 * `options.cap` is the largest number of results in the list. `total` in the result counts all
 * results, so that the modal can tell the user how many it hides.
 */
export function buildListing(
  entries: readonly Entry[],
  hits: readonly Hit[],
  filters: Filters,
  options: ListOptions,
): Listing {
  const { sort, group, kind, now, cap } = options;
  const passed = hits.filter((h) => filtersAccept(filters, entries[h.index], now));
  const total = passed.length;
  // The sort is stable, so equal entries keep the order of the hits.
  if (sort !== 'relevance') passed.sort((a, b) => compareBy(sort, entries[a.index], entries[b.index]));
  const sections: [string, Hit[]][] = [];
  if (group === 'none') {
    sections.push(['', passed]);
  } else {
    const byKey = new Map<string, { order: number; label: string; items: Hit[] }>();
    for (const hit of passed) {
      const [order, label] = groupKeyOf(entries[hit.index], group, kind, now);
      const key = `${order}\u0000${label}`;
      let bucketOfHits = byKey.get(key);
      if (!bucketOfHits) {
        bucketOfHits = { order, label, items: [] };
        byKey.set(key, bucketOfHits);
      }
      bucketOfHits.items.push(hit);
    }
    const ordered = [...byKey.values()].sort((a, b) => a.order - b.order || cmpStr(a.label, b.label));
    for (const g of ordered) sections.push([g.label, g.items]);
  }
  let remaining = cap;
  const out: Section[] = [];
  for (const [label, all] of sections) {
    if (remaining === 0) break;
    const items = all.slice(0, remaining).map((hit) => ({ ...hit }));
    remaining -= items.length;
    if (items.length === 0) continue;
    out.push({ label: group !== 'none' ? label : undefined, items });
  }
  const shown = out.reduce((n, s) => n + s.items.length, 0);
  return { sections: out, total, shown };
}

// ---- layout ----

/** One row of the visible list. */
export interface Row {
  /** Position of the row among all rows. The keyboard selection uses it. */
  pos: number;
  /** Index of the entry in the entry list. */
  index: number;
  /** Matched char positions in the title. */
  titlePos: number[];
  /** Matched char positions in the subtitle. */
  subPos: number[];
  /** `true` for a row of the recent block. The same entry can have a recent row and a result row. */
  recent: boolean;
}

/** Rows under one header. */
export interface Block {
  /** Header text. `undefined` for the flat list. */
  label: string | undefined;
  /** Rows in order. */
  rows: Row[];
}

/** What the modal draws: the recent items, then the results. */
export interface Layout {
  /** Blocks in order. */
  blocks: Block[];
  /** Number of rows. The selection goes from 0 to `count - 1`. */
  count: number;
  /** Number of results that the list hides. The modal shows a "Show more" row when it is above 0. */
  more: number;
}

/** Returns an empty layout. */
export const emptyLayout = (): Layout => ({ blocks: [], count: 0, more: 0 });

/** Number of positions that the keyboard can select: the rows and the "Show more" row. */
export const layoutSelectable = (l: Layout): number => l.count + (l.more > 0 ? 1 : 0);

/** Returns the entry index of the row at a position. The "Show more" row has none. */
export const layoutIndexAt = (l: Layout, pos: number): number | undefined =>
  l.blocks.flatMap((b) => b.rows).find((r) => r.pos === pos)?.index;

/**
 * Returns the selection key of each row, in display order.
 *
 * The key names the item, not its position. A recent row and a result row of the same
 * entry have different keys.
 */
export function layoutKeys(l: Layout, entries: readonly Entry[]): string[] {
  const keys: string[] = [];
  for (const row of l.blocks.flatMap((b) => b.rows)) {
    const entry = entries[row.index];
    if (!entry) continue;
    keys.push(row.recent ? `recent:${entry.id}` : entry.id);
  }
  return keys;
}

/** Selection key of the "Show more" row. */
export const MORE_KEY = '\u0000more';

/**
 * Returns the position of the selection after the list changed.
 *
 * The selection belongs to an item, not to a position. A run can finish while the user reads
 * a list that is sorted by return, and then the runs change their positions. The selection
 * stays on the same item. When the item is gone, the selection keeps its old position, but
 * not beyond the end of the list. `keys` are the row keys in display order. `more` tells that
 * the list has a "Show more" row after the last row.
 */
export function resolveSelection(
  keys: readonly string[],
  more: boolean,
  selected: string | undefined,
  fallback: number,
): number {
  const total = keys.length + (more ? 1 : 0);
  if (total === 0) return 0;
  if (selected !== undefined) {
    if (more && selected === MORE_KEY) return keys.length;
    const pos = keys.indexOf(selected);
    if (pos >= 0) return pos;
  }
  return Math.min(fallback, total - 1);
}

/**
 * Puts the recent items in front of the results.
 *
 * `recent` holds entry indexes. Pass an empty list to leave the recent block out.
 */
export function layout(listing: Listing, recent: readonly number[], kind: Kind): Layout {
  const blocks: Block[] = [];
  let pos = 0;
  if (recent.length > 0) {
    blocks.push({
      label: 'Recent',
      rows: recent.map((index) => ({ pos: pos++, index, titlePos: [], subPos: [], recent: true })),
    });
  }
  const flatHasHeader = recent.length > 0;
  for (const section of listing.sections) {
    const label = section.label ?? (flatHasHeader ? `All ${kindPlural(kind)}` : undefined);
    blocks.push({
      label,
      rows: section.items.map((hit) => ({
        pos: pos++,
        index: hit.index,
        titlePos: [...hit.titlePos],
        subPos: [...hit.subPos],
        recent: false,
      })),
    });
  }
  return { blocks, count: pos, more: Math.max(0, listing.total - listing.shown) };
}

// ---- keyboard ----

/**
 * Moves the selection by one step and wraps around at both ends.
 *
 * With no item, the result is 0.
 */
export function step(current: number, count: number, forward: boolean): number {
  if (count === 0) return 0;
  const cur = Math.min(current, count - 1);
  return forward ? (cur + 1) % count : (cur + count - 1) % count;
}

/** Moves the selection by a page. The selection stops at both ends. */
export function page(current: number, count: number, forward: boolean, size: number): number {
  if (count === 0) return 0;
  const cur = Math.min(current, count - 1);
  return forward ? Math.min(cur + size, count - 1) : Math.max(0, cur - size);
}

// ---- recent items ----

/** Puts an item at the front of a recent list. An older copy goes away. The list keeps `max` items. */
export const pushRecent = (list: readonly string[], item: string, max: number): string[] =>
  [item, ...list.filter((x) => x !== item)].slice(0, max);

/** Reads a stored recent list. Text that is not a list of strings gives an empty list. */
export function decodeList(text: string): string[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) && value.every((v) => typeof v === 'string') ? (value as string[]) : [];
  } catch {
    return [];
  }
}

/** Writes a recent list for storage. */
export const encodeList = (list: readonly string[]): string => JSON.stringify(list);

/**
 * Finds the entries of the recent ids. Returns the entry indexes in recent order, and the
 * ids that still exist, so that the caller can drop the ids of removed items.
 */
export function resolveRecent(entries: readonly Entry[], ids: readonly string[]): [number[], string[]] {
  const indexes: number[] = [];
  const kept: string[] = [];
  for (const id of ids) {
    const index = entries.findIndex((e) => e.id === id);
    if (index >= 0) {
      indexes.push(index);
      kept.push(id);
    }
  }
  return [indexes, kept];
}

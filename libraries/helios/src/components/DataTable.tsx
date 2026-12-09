/**
 * Data table: a virtual table that loads its rows page by page. Port of `components/data_table.rs`.
 *
 * The table asks the fetcher only for the pages in view. A click on a header sorts the rows. The
 * service has no sort, so a sort first loads all pages, then orders the rows in the browser. A sort
 * waits for pages that are already in flight and loads the other pages in small batches.
 */
import { createEffect, createSignal, on, onCleanup, Show } from 'solid-js';
import type { ApiError, RowsPage } from '../domain';
import { invertOrder, missingPages, SortKey, sortedOrder } from '../lib/vwindow';
import { ROW_H, VirtualTable, type Cell, type Column, type SortState } from './VirtualTable';

/** Rows per request. The service allows at most 1000. */
export const PAGE_SIZE = 1000;

/** A function that loads one page: offset and limit in, rows out. A rejection should carry an `ApiError`. */
export type PageFetcher<T> = (offset: number, limit: number) => Promise<RowsPage<T>>;

/** A column with the functions that read a cell and a sort key from a row. */
export interface ColumnDef<T> {
  column: Column;
  cell: (row: T) => Cell;
  key: (row: T) => SortKey;
}

/** Creates a column definition (Rust: `ColumnDef::new`). */
export const columnDef = <T,>(column: Column, cell: (row: T) => Cell, key: (row: T) => SortKey): ColumnDef<T> => ({
  column,
  cell,
  key,
});

/** Builds a page fetcher over rows that are already in memory. `delayMs` simulates a network. */
export function memoryFetcher<T>(rows: readonly T[], delayMs = 0): PageFetcher<T> {
  return (offset, limit) =>
    new Promise((resolve) => {
      const start = Math.min(offset, rows.length);
      const end = Math.min(start + limit, rows.length);
      const page = { total: rows.length, offset: start, rows: rows.slice(start, end) };
      if (delayMs > 0) setTimeout(() => resolve(page), delayMs);
      else resolve(page);
    });
}

/** Number of pages that a sort loads at the same time. */
const SORT_CONCURRENCY = 5;

const asApiError = (error: unknown): ApiError =>
  error && typeof error === 'object' && 'message' in error
    ? { code: String((error as Partial<ApiError>).code ?? 'internal'), message: String((error as ApiError).message) }
    : { code: 'internal', message: String(error) };

/**
 * Paged rows with a sort order. Every task checks `alive` after each `await`; the table clears
 * the flag when it goes away, so a late task does not write to a disposed table.
 */
class RowStore<T> {
  readonly total = createSignal(0);
  readonly version = createSignal(0, { equals: false });
  readonly error = createSignal<ApiError | undefined>(undefined);
  readonly sortProgress = createSignal<number | undefined>(undefined);
  private pages = new Map<number, T[]>();
  /** Pages in flight. A waiter awaits the promise, which resolves when the load ends. */
  private pending = new Map<number, Promise<void>>();
  private order: { forward: Uint32Array; inverse: Uint32Array } | undefined;
  private generation = 0;
  alive = true;

  constructor(private fetch: PageFetcher<T>) {}

  private bump() {
    this.version[1](0);
  }

  hasPage(page: number): boolean {
    return this.pages.has(page);
  }

  /** Loads one page and returns when it is in memory or the load failed. Waits for a load in flight. */
  async loadPage(page: number): Promise<void> {
    if (!this.alive || this.pages.has(page)) return;
    const inFlight = this.pending.get(page);
    if (inFlight) return inFlight;
    let resolve!: () => void;
    this.pending.set(page, new Promise<void>((r) => (resolve = r)));
    try {
      const rows = await this.fetch(page * PAGE_SIZE, PAGE_SIZE);
      if (this.alive) {
        this.total[1](rows.total);
        this.pages.set(page, rows.rows);
        this.error[1](undefined);
        this.bump();
      }
    } catch (error) {
      if (this.alive) this.error[1](asApiError(error));
    } finally {
      this.pending.delete(page);
      // Wake the waiters last. They find the page in memory.
      resolve();
    }
  }

  /** Loads the pages that cover the display range `[start, end)`. */
  ensure(start: number, end: number) {
    if (!this.alive) return;
    // With a sort order the display range maps to scattered rows. The table then loads all pages.
    const [s, e] = this.order ? [0, this.total[0]()] : [start, end];
    for (const page of missingPages(s, e, PAGE_SIZE, (p) => this.pages.has(p))) void this.loadPage(page);
  }

  /** Loads every page and reports progress. Returns `false` when the sort cannot finish. */
  private async loadAll(ticket: number): Promise<boolean> {
    const isCurrent = () => this.alive && this.generation === ticket;
    // The first page tells the total. Read the total only after it arrived.
    await this.loadPage(0);
    if (!isCurrent() || !this.hasPage(0)) return false;
    const pages = Math.max(Math.ceil(this.total[0]() / PAGE_SIZE), 1);
    this.sortProgress[1](1 / pages);
    let next = 1;
    while (next < pages) {
      const end = Math.min(next + SORT_CONCURRENCY, pages);
      // Start the whole batch, then wait for each page.
      const batch = Array.from({ length: end - next }, (_, i) => next + i);
      batch.forEach((page) => void this.loadPage(page));
      for (const page of batch) {
        await this.loadPage(page);
        if (!isCurrent() || !this.hasPage(page)) return false;
      }
      next = end;
      this.sortProgress[1](next / pages);
    }
    return true;
  }

  /** Returns the source index of a display row. */
  sourceIndex(display: number): number {
    return this.order?.forward[display] ?? display;
  }

  /** Returns the display row of a source row. */
  displayIndex(source: number): number {
    return this.order?.inverse[source] ?? source;
  }

  /** Reads a display row (reactive: tracks the store version). */
  withRow<R>(display: number, read: (row: T) => R): R | undefined {
    this.version[0]();
    const source = this.sourceIndex(display);
    const row = this.pages.get(Math.floor(source / PAGE_SIZE))?.[source % PAGE_SIZE];
    return row === undefined ? undefined : read(row);
  }

  /** Applies a sort. `undefined` restores the service order. */
  async applySort(sort: SortState, key: ((row: T) => SortKey) | undefined): Promise<void> {
    if (!this.alive) return;
    const ticket = ++this.generation;
    if (!sort || !key) {
      this.order = undefined;
      this.sortProgress[1](undefined);
      this.bump();
      return;
    }
    this.sortProgress[1](0);
    const loaded = await this.loadAll(ticket);
    if (!this.alive || this.generation !== ticket) return;
    if (!loaded) {
      // `error` shows the reason. The rows stay in the service order.
      this.sortProgress[1](undefined);
      return;
    }
    const total = this.total[0]();
    const forward = sortedOrder(
      total,
      (index) => {
        const row = this.pages.get(Math.floor(index / PAGE_SIZE))?.[index % PAGE_SIZE];
        return row === undefined ? SortKey.none : key(row);
      },
      sort[1],
    );
    this.order = { forward, inverse: invertOrder(forward) };
    this.sortProgress[1](undefined);
    this.bump();
  }
}

export interface DataTableProps<T> {
  columns: readonly ColumnDef<T>[];
  fetch: PageFetcher<T>;
  emptyText?: string;
  /** Called with the row when the user clicks a row (or presses Enter on it). */
  onActivate?: (row: T) => void;
  /** Row height in pixels. It must match a row token: `--row-h` (the default) or `--row-h-lg`. */
  rowH?: number;
}

/** A virtual table whose rows come from a fetcher in pages. */
export function DataTable<T>(props: DataTableProps<T>) {
  const store = new RowStore<T>(props.fetch);
  // Tasks in flight stop at their next check when the table goes away.
  onCleanup(() => (store.alive = false));
  const [sort, setSort] = createSignal<SortState>(undefined);
  const [total] = store.total;
  const [version] = store.version;
  const [error] = store.error;
  const [sortProgress] = store.sortProgress;

  // Load the first page to learn the total.
  void store.loadPage(0);

  createEffect(
    on(sort, (current) => {
      const key = current ? props.columns[current[0]]?.key : undefined;
      void store.applySort(current, key);
    }),
  );

  // The table is loading until the first page or an error arrives.
  const loading = () => {
    version();
    return error() === undefined && !store.hasPage(0);
  };
  const row = (display: number): Cell[] | undefined =>
    store.withRow(display, (r) => props.columns.map((d) => d.cell(r)));
  // The selection holds the source row, so it stays on the same row after a sort.
  const [selectedSource, setSelectedSource] = createSignal<number | undefined>(undefined);
  const selected = () => {
    version();
    const source = selectedSource();
    return source === undefined ? undefined : store.displayIndex(source);
  };
  const onSelect = (display: number) => setSelectedSource(store.sourceIndex(display));
  const onRowClick = (display: number) => {
    onSelect(display);
    const r = store.withRow(display, (x) => x);
    if (props.onActivate && r !== undefined) props.onActivate(r);
  };

  return (
    <div class="flex flex-col flex-1 min-h-0 relative">
      <VirtualTable
        columns={props.columns.map((c) => c.column)}
        total={total()}
        row={row}
        sort={sort()}
        onSort={setSort}
        onRange={([start, end]) => store.ensure(start, end)}
        rowH={props.rowH ?? ROW_H}
        emptyText={props.emptyText}
        onRowClick={onRowClick}
        onSelect={onSelect}
        selected={selected()}
        loading={loading()}
      />
      <Show when={sortProgress() !== undefined}>
        <div class="absolute right-3 bottom-3 px-3 py-1.5 bg-bg-2 border border-glass-border rounded-md shadow-pop text-sm">
          {`Loading all rows to sort: ${((sortProgress() ?? 0) * 100).toFixed(0)}%`}
        </div>
      </Show>
      <Show when={error()}>
        {(e) => (
          <div class="absolute left-3 bottom-3 px-3 py-1.5 bg-bg-2 border border-danger rounded-md text-danger-text text-sm">
            {`${e().code}: ${e().message}`}
          </div>
        )}
      </Show>
    </div>
  );
}

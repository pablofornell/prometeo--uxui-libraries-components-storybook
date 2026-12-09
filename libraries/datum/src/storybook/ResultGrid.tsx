/**
 * A result / table data panel the way the app composes it (features/table/TableView.tsx, features/output): GridToolbar,
 * optional GridFilterBar, DataGrid with the floating GridPagingPill, and the PendingSqlPreview of the pending changes.
 * The host state the app kept in its stores (rows, paging, view toggles, preview) lives here. Stories only.
 */
import { Show, createMemo, createSignal, onCleanup, type JSX } from "solid-js";
import { DataGrid, type SelectionInfo } from "../grid/DataGrid";
import { GridFilterBar, GridPagingPill, GridToolbar, type PageSize } from "../grid/GridToolbar";
import { PendingSqlPreview } from "../grid/SqlPreview";
import { previewSql, sqlCopiedNotice } from "../grid/sql/sql";
import type { Cell, DataGridApi, GridChange, GridViewState, SortSpec, ViewMode } from "../grid/types";
import { notify } from "../ui/Notification";
import { openMenu } from "../ui/Menu";
import { TABLES, createRowStore, fkColumnsOf, shopNavigation, type TableName } from "./shopData";

export interface ResultGridProps {
  table: TableName;
  rows: number;
  editable?: boolean;
  viewMode?: ViewMode;
  transposed?: boolean;
  dialect?: "postgres" | "mysql" | "sqlite" | "oracle";
  /** WHERE / ORDER BY bar over the grid (filters the sample rows with a tiny `column op value` evaluator). */
  filterBar?: boolean;
  initialWhere?: string;
  sort?: SortSpec[];
  /** Rows arrive in pages of this size; the pill and "load more" fetch the next ones. */
  pageSize?: number;
  /** Rows loaded at first when `hasMore` is used (`onNeedMore` appends `pageSize` after a delay). */
  loadMore?: boolean;
  /** Seeds pending changes (an update, a deleted row and an inserted row) after mount. */
  seedPending?: boolean;
  /** Opens the pending SQL preview after seeding. */
  openPreview?: boolean;
  /** Opens the record view side panel. */
  recordView?: boolean;
  onSelectionChange?: (info: SelectionInfo) => void;
  /** Height of the frame (CSS); the grid fills it. */
  height?: string;
}

type Op = "=" | "<>" | "!=" | ">" | "<" | ">=" | "<=" | "like";

/** `status = 'shipped'`, `total > 100`, `notes is null`, `email like '%@example.com'`: enough for the story. */
function compileWhere(where: string, names: string[]): ((row: Cell[]) => boolean) | string | null {
  const w = where.trim();
  if (!w) return null;
  const isNull = /^(\w+)\s+is\s+(not\s+)?null$/i.exec(w);
  if (isNull) {
    const ci = names.indexOf(isNull[1].toLowerCase());
    if (ci < 0) return `Unknown column ${isNull[1]}`;
    const not = !!isNull[2];
    return (row) => (row[ci] === null) !== not;
  }
  const m = /^(\w+)\s*(=|<>|!=|>=|<=|>|<|like)\s*(.+)$/i.exec(w);
  if (!m) return "Supported here: column = value, column > n, column like '%x%', column is [not] null";
  const ci = names.indexOf(m[1].toLowerCase());
  if (ci < 0) return `Unknown column ${m[1]}`;
  const op = m[2].toLowerCase() as Op;
  const raw = m[3].trim();
  const value = /^'.*'$/.test(raw) ? raw.slice(1, -1) : raw;
  const num = Number(value);
  const cmp = (v: Cell): number | null => {
    if (v === null || v === undefined) return null;
    const n = Number(v);
    if (!Number.isNaN(n) && !Number.isNaN(num) && typeof v !== "boolean") return n - num;
    const s = typeof v === "string" ? v : JSON.stringify(v);
    return s < value ? -1 : s > value ? 1 : 0;
  };
  if (op === "like") {
    const re = new RegExp("^" + value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$", "i");
    return (row) => row[ci] !== null && re.test(String(row[ci]));
  }
  return (row) => {
    const c = cmp(row[ci]);
    if (c === null) return false;
    return op === "=" ? c === 0 : op === "<>" || op === "!=" ? c !== 0 : op === ">" ? c > 0 : op === "<" ? c < 0 : op === ">=" ? c >= 0 : c <= 0;
  };
}

export function ResultGrid(props: ResultGridProps): JSX.Element {
  const table = TABLES[props.table];
  const pageSize = props.pageSize ?? 500;
  const store = createRowStore(table, props.loadMore ? pageSize : props.rows);
  const [version, setVersion] = createSignal(0);
  const [pending, setPending] = createSignal(0);
  const [view, setView] = createSignal<GridViewState>();
  const [viewMode, setViewMode] = createSignal<ViewMode>(props.viewMode ?? "table");
  const [loading, setLoading] = createSignal(false);
  const [preview, setPreview] = createSignal(false);
  const [where, setWhere] = createSignal(props.initialWhere ?? "");
  const [orderBy, setOrderBy] = createSignal("");
  const [applied, setApplied] = createSignal(props.initialWhere ?? "");
  const [pill, setPill] = createSignal<PageSize>(pageSize);
  const [api, setApi] = createSignal<DataGridApi>();
  const timers: number[] = [];
  onCleanup(() => timers.forEach(clearTimeout));

  const names = table.columns.map((c) => c.name);
  /** Row indexes the WHERE leaves (null: all rows). */
  const filtered = createMemo(() => {
    version();
    const f = compileWhere(applied(), names);
    if (typeof f === "string") {
      queueMicrotask(() => notify({ kind: "error", title: "Filter", body: f, timeout: 5000 }));
      return null;
    }
    if (!f) return null;
    const out: number[] = [];
    for (let i = 0; i < store.rowCount(); i++) if (f(store.getRow(i)!)) out.push(i);
    return out;
  });
  const rowCount = () => (version(), filtered()?.length ?? store.rowCount());
  const getRow = (i: number) => {
    const f = filtered();
    return store.getRow(f ? f[i] : i);
  };
  const hasMore = () => !!props.loadMore && store.rowCount() < props.rows;

  const needMore = () => {
    if (loading() || !hasMore()) return;
    setLoading(true);
    timers.push(
      window.setTimeout(() => {
        store.grow(Math.min(pageSize, props.rows - store.rowCount()));
        setVersion((v) => v + 1);
        setLoading(false);
      }, 900),
    );
  };

  const submit = (changes: GridChange[]) => {
    store.apply(changes);
    setVersion((v) => v + 1);
    setPreview(false);
    notify({ kind: "success", title: "Changes submitted", body: `${changes.length} row change${changes.length === 1 ? "" : "s"} applied to ${table.name}.`, timeout: 3000 });
    return true;
  };

  const ref = { schema: "public", name: table.name, kind: "table" as const };
  const sql = () => {
    const a = api();
    if (!a) return "";
    return previewSql(props.dialect ?? "postgres", ref, table.columns, a.getChanges());
  };

  let frame!: HTMLDivElement;
  // `apiRef` runs while the grid is set up, before its root is in the DOM: the calls wait for the mount
  const seed = (a: DataGridApi) => {
    setApi(a);
    queueMicrotask(() => {
      if (props.transposed) a.setTransposed(true);
      if (props.recordView) a.showSidePanel("record");
      if (!props.seedPending) return;
      // the user's moves: a NULL set in row 2, row 4 deleted, a new row (like the keyboard does: arrows, then the actions)
      const grid = frame.querySelector<HTMLElement>(".dgg");
      if (!grid) return;
      const key = (k: string) => grid.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      a.focus();
      key("ArrowDown");
      key("ArrowDown");
      key("ArrowRight");
      key("ArrowRight");
      key("ArrowRight");
      key("ArrowRight");
      a.setNull();
      key("ArrowDown");
      key("ArrowDown");
      a.deleteRows();
      a.addRow();
      if (props.openPreview) setPreview(true);
    });
  };

  return (
    <div ref={frame} style={{ height: props.height ?? "100%", display: "flex", "flex-direction": "column", "min-height": 0, background: "var(--dg-editor-bg)" }}>
      <GridToolbar
        editable={props.editable}
        hasChanges={pending() > 0}
        emptyResult={rowCount() === 0 && pending() === 0}
        txMode="Auto"
        onTxMenu={(r) => openMenu([{ label: "Auto", checked: true }, { label: "Manual" }], { x: r.left, y: r.bottom + 2 })}
        viewMode={viewMode()}
        onViewModeChange={setViewMode}
        transposed={!!view()?.transposed}
        onTransposeChange={() => api()?.toggleTranspose()}
        onRecordView={() => api()?.toggleRecordView()}
        recordViewOpen={!!view()?.sidePanel}
        onFind={() => api()?.toggleFind()}
        findOpen={!!view()?.findOpen}
        localFilterEnabled={view()?.localFilterEnabled ?? true}
        localFilterActive={!!view()?.localFilterActive}
        onLocalFilterEnabledChange={(on) => api()?.setLocalFilterEnabled(on)}
        onClearLocalFilter={() => api()?.clearLocalFilter()}
        onManageColumns={(anchor) => api()?.openManageColumns(anchor)}
        columnsHidden={(view()?.hiddenColumns ?? 0) > 0}
        onColumnSearch={() => api()?.toggleColumnSearch()}
        columnSearchOpen={!!view()?.columnSearchOpen}
        columnSearchShortcut="Ctrl+Alt+Shift+F"
        onReload={() => setVersion((v) => v + 1)}
        onAddRow={() => api()?.addRow()}
        onDeleteRows={() => api()?.deleteRows()}
        onRevert={() => api()?.revertSelected()}
        onPreview={() => setPreview(true)}
        onSubmit={() => api()?.submit()}
        extractor="CSV"
        onExtractorMenu={(r) => openMenu([{ label: "CSV", checked: true }, { label: "TSV" }, { label: "JSON" }, { label: "Markdown" }, { label: "SQL Inserts" }], { x: r.left, y: r.bottom + 2, title: "Data Extractors" })}
        onDDL={() => notify({ kind: "info", title: "DDL", body: `create table public.${table.name} (…)`, timeout: 3000 })}
        onSql={() => notify({ kind: "info", title: "Query", body: `select * from public.${table.name}`, timeout: 3000 })}
        onExport={() => notify({ kind: "info", title: "Export Data", body: "The export dialog belongs to the host.", timeout: 3000 })}
      />
      <Show when={props.filterBar}>
        <GridFilterBar where={where()} orderBy={orderBy()} onWhereChange={setWhere} onOrderByChange={setOrderBy} onApply={() => setApplied(where())} />
      </Show>
      <div style={{ flex: 1, "min-height": 0, position: "relative" }}>
        <DataGrid
          columns={table.columns}
          rowCount={rowCount()}
          getRow={getRow}
          version={version()}
          editable={props.editable}
          onSubmit={submit}
          onChangesChange={setPending}
          tableName={`public.${table.name}`}
          sqlTable={ref}
          onSqlCopied={(kind, count, skipped) => notify({ kind: "info", ...sqlCopiedNotice(kind, count, skipped), timeout: 3000 })}
          sort={props.sort}
          dialect={props.dialect ?? "postgres"}
          viewMode={viewMode()}
          navigation={shopNavigation(props.table, (label, row) => notify({ kind: "info", title: "Go To", body: `${label} for ${JSON.stringify(row[names[0]])} would open in a new tab.`, timeout: 3000 }))}
          fkColumns={() => fkColumnsOf(props.table)}
          cellSource={store.cellSource}
          onSaveValueFile={async (name, ext, bytes) => (notify({ kind: "info", title: "Save to file", body: `${name}.${ext}: ${bytes.length} bytes (the host writes the file).`, timeout: 3000 }), true)}
          hasMore={hasMore()}
          loadingMore={loading()}
          onNeedMore={needMore}
          bottomPad={props.pageSize ? 40 : 0}
          onSelectionChange={props.onSelectionChange}
          onViewChange={setView}
          apiRef={seed}
        >
          <Show when={props.pageSize}>
            <GridPagingPill
              rowCount={rowCount()}
              pageSize={pill()}
              defaultPageSize={500}
              onPageSizeChange={setPill}
              loading={loading()}
              ofTotal={store.rowCount()}
              ofMore={hasMore()}
              onCountRows={() => notify({ kind: "info", title: "Count Rows", body: `${props.rows.toLocaleString("en")} rows`, timeout: 3000 })}
              onNextPage={hasMore() ? needMore : undefined}
            />
          </Show>
        </DataGrid>
      </div>
      <Show when={preview()}>
        <PendingSqlPreview sql={sql()} bounds={frame.getBoundingClientRect()} onSubmit={() => api()?.submit()} onCancel={() => setPreview(false)} />
      </Show>
    </div>
  );
}

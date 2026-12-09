import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { type Component, createSignal } from "solid-js";
import { fn } from "storybook/test";
import { docOnly } from "../storybook/argTypes";
import { configureDatum } from "../internal/settings";
import { ResultGrid } from "../storybook/ResultGrid";
import { TABLES, createRowStore, type TableName } from "../storybook/shopData";
import { withHosts } from "../storybook/withHosts";
import { DataGrid, type SelectionInfo } from "./DataGrid";

interface Args {
  table: TableName;
  rows: number;
  editable: boolean;
  viewMode: "table" | "text";
  transposed: boolean;
  dialect: "postgres" | "mysql" | "sqlite" | "oracle";
  filterBar: boolean;
  recordView: boolean;
  alternateRows: boolean;
  nullText: string;
  onSelectionChange?: (info: SelectionInfo) => void;
}

/** DataGrid props the stories drive through the sample (`ResultGrid`): documented in the table, no control. */
const GRID_PROPS = [
  "columns", "rowCount", "getRow", "version", "hasMore", "loadingMore", "onNeedMore", "onSubmit", "onChangesChange", "tableName", "sort", "onSortChange",
  "sortMode", "onCopy", "onReload", "onColumnFilter", "onColumnsChange", "initialColumns", "navigation", "cellSource", "onSaveValueFile",
  "onLoadValueFile", "extractorLabel", "onChangeExtractor", "onExportToClipboard", "sqlTable", "sqlKinds", "onSqlCopied", "bottomPad", "fkColumns",
  "rowNumberOffset", "onViewChange", "apiRef", "children",
] as const;

const meta = {
  title: "Datum/Grid/DataGrid",
  // The stories render the grid through the sample result panel (custom args); the cast lets autodocs show DataGrid's props table.
  component: DataGrid as unknown as Component<Args>,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          "The virtualized result and table data grid with DataGrip's look. Rows come on demand from `getRow(i)` and only the visible window of rows and columns is drawn, so 100 000 rows " +
          "scroll like 100. It covers cell editing with pending changes (submitted through `onSubmit`), local sort and value filter, Find (Ctrl+F), column search, Manage Columns (Ctrl+F12), " +
          "transpose, text view, the record view side panel, the value viewer (Shift+Enter), foreign key navigation (Ctrl+Click, F4) and Generate SQL; `apiRef` exposes the imperative API. " +
          "Keyboard: arrows, Page Up/Down, Home/End, Enter or F2 to edit, Esc to cancel, Ctrl+C to copy. The stories place it in the result panel the app builds around it " +
          "(`GridToolbar`, `GridFilterBar`, `GridPagingPill`, `PendingSqlPreview`; see `storybook/ResultGrid.tsx`); the controls in the **Story** group drive that sample.",
      },
    },
  },
  args: {
    table: "orders",
    rows: 2000,
    editable: true,
    viewMode: "table",
    transposed: false,
    dialect: "postgres",
    filterBar: false,
    recordView: false,
    alternateRows: false,
    nullText: "<null>",
    onSelectionChange: fn(),
  },
  argTypes: {
    ...docOnly(GRID_PROPS),
    table: { control: "select", options: ["customers", "products", "orders", "order_items"], description: "Sample table of the shop schema.", table: { category: "Story" } },
    rows: { control: { type: "number", min: 0, max: 100000, step: 100 }, description: "Rows in the sample result.", table: { category: "Story" } },
    transposed: { control: "boolean", description: "View as > Transpose.", table: { category: "Story" } },
    filterBar: { control: "boolean", description: "Show the WHERE / ORDER BY bar.", table: { category: "Story" } },
    recordView: { control: "boolean", description: "Open the record view side panel.", table: { category: "Story" } },
    alternateRows: { control: "boolean", description: "`configureDatum({ gridAlternateRows })`.", table: { category: "Story" } },
    nullText: { control: "text", description: "`configureDatum({ gridNullText })`.", table: { category: "Story" } },
    viewMode: { control: "inline-radio", options: ["table", "text"] },
    dialect: { control: "select", options: ["postgres", "mysql", "sqlite", "oracle"] },
  },
  render: (args: Args) => {
    configureDatum({ gridAlternateRows: args.alternateRows, gridNullText: args.nullText });
    return (
      <div style={{ height: "100vh" }}>
        <ResultGrid
          table={args.table}
          rows={args.rows}
          editable={args.editable}
          viewMode={args.viewMode}
          transposed={args.transposed}
          dialect={args.dialect}
          filterBar={args.filterBar}
          recordView={args.recordView}
          onSelectionChange={args.onSelectionChange}
        />
      </div>
    );
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "Every knob of the sample: table, row count, editing, view mode, dialect, alternate rows, NULL text." } } },
};

export const Virtualized100k: Story = {
  name: "Virtualized 100k Rows",
  parameters: { docs: { description: { story: "100 000 orders: only the visible window is in the DOM. The line under the grid follows the selection." } } },
  args: { rows: 100000, editable: false },
  render: (args: Args) => {
    const [sel, setSel] = createSignal<SelectionInfo | null>(null);
    return (
      <div style={{ height: "100vh", display: "flex", "flex-direction": "column" }}>
        <div style={{ flex: 1, "min-height": 0 }}>
          <ResultGrid
            table="orders"
            rows={args.rows}
            editable={args.editable}
            onSelectionChange={(info) => {
              setSel(info);
              args.onSelectionChange?.(info);
            }}
          />
        </div>
        <div style={{ height: "24px", padding: "0 10px", display: "flex", "align-items": "center", gap: "16px", font: "12px var(--dg-font-ui)", color: "var(--dg-text-secondary)", background: "var(--dg-panel-bg)", "border-top": "1px solid var(--dg-border)" }}>
          <span>{args.rows.toLocaleString("en")} rows</span>
          <span>{sel()?.row ? `${sel()!.row}:${sel()!.col}` : "no selection"}</span>
          <span>{sel()?.numeric ? `Sum: ${sel()!.numeric!.sum.toFixed(2)}` : ""}</span>
        </div>
      </div>
    );
  },
};

export const EditablePendingChanges: Story = {
  parameters: { docs: { description: { story: "Pending changes made with the keyboard: a cell set to NULL, a deleted row and a new row. The preview shows the SQL Submit would run." } } },
  args: { table: "customers", rows: 300 },
  render: (args: Args) => (
    <div style={{ height: "100vh" }}>
      <ResultGrid table={args.table} rows={args.rows} editable seedPending openPreview dialect={args.dialect} />
    </div>
  ),
};

export const SortAndFilter: Story = {
  parameters: { docs: { description: { story: "Sorted by total (descending, then id) and filtered with the WHERE bar. Header clicks sort; the funnel opens the local value filter." } } },
  args: { rows: 3000 },
  render: (args: Args) => (
    <div style={{ height: "100vh" }}>
      <ResultGrid table="orders" rows={args.rows} editable={false} filterBar initialWhere="status = 'shipped'" sort={[{ col: 5, dir: "desc" }, { col: 0, dir: "asc" }]} />
    </div>
  ),
};

export const Transposed: Story = {
  args: { table: "products", rows: 60, transposed: true },
  parameters: { docs: { description: { story: "View as > Transpose: rows become columns (records side by side)." } } },
};

export const TextView: Story = {
  args: { table: "customers", rows: 200, viewMode: "text", editable: false },
  parameters: { docs: { description: { story: "View as > Text: the fixed-width text result mode." } } },
};

export const ForeignKeys: Story = {
  args: { table: "order_items", rows: 1500 },
  parameters: { docs: { description: { story: "Foreign key columns (`order_id`, `product_id`): key icon, Ctrl+Click link, F4 or Go To in the menu." } } },
};

export const JsonAndBinary: Story = {
  name: "JSON And Binary",
  args: { table: "products", rows: 400, recordView: true },
  parameters: { docs: { description: { story: "jsonb attributes and bytea images. Shift+Enter on an image cell opens the value viewer, which loads the whole value." } } },
};

export const ReadOnly: Story = {
  args: { table: "customers", rows: 500, editable: false },
  parameters: { docs: { description: { story: "A query result without a table: no editing and no add / delete group." } } },
};

export const LoadingMore: Story = {
  parameters: { docs: { description: { story: "The server has more rows: they arrive in pages of 200 as the viewport nears the end (the pill shows `of N+`)." } } },
  args: { rows: 1000, editable: false },
  render: (args: Args) => (
    <div style={{ height: "100vh" }}>
      <ResultGrid table="orders" rows={args.rows} pageSize={200} loadMore editable={false} />
    </div>
  ),
};

export const BareFixedHeight: Story = {
  parameters: { layout: "padded", docs: { description: { story: "The bare grid in a fixed 320 px frame, without the toolbar: what a host embeds." } } },
  render: () => {
    const store = createRowStore(TABLES.products, 50);
    return (
      <div style={{ height: "320px", border: "1px solid var(--dg-border)" }}>
        <DataGrid columns={store.columns} rowCount={store.rowCount()} getRow={store.getRow} cellSource={store.cellSource} />
      </div>
    );
  },
};

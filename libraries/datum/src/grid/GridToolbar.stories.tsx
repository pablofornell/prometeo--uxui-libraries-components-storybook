import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import { withHosts } from "../storybook/withHosts";
import { openMenu } from "../ui/Menu";
import { showOsd } from "../ui/Osd";
import { GridToolbar, type GridToolbarProps } from "./GridToolbar";
import type { ViewMode } from "./types";

/** A logged handler (Actions panel) that also confirms on screen. */
const osd = (text: string) => fn(() => showOsd(text));

/** Every handler wired (the buttons without a handler are hidden or disabled, like in the app). */
const handlers: Partial<GridToolbarProps> = {
  onReload: osd("Reload Page"),
  onCancel: osd("Cancel Running Statements"),
  onAddRow: osd("Add Row"),
  onDeleteRows: osd("Delete Rows"),
  onRevert: osd("Revert Selected"),
  onPreview: osd("Preview Pending Changes"),
  onSubmit: osd("Submit"),
  onDDL: osd("Open DDL"),
  onSql: osd("Show Query"),
  onOpenInEditor: osd("Open in Editor"),
  onExport: osd("Export Data"),
  onPin: osd("Pin Tab"),
  onTxMenu: fn((r: DOMRect) => openMenu([{ label: "Auto", checked: true }, { label: "Manual" }], { x: r.left, y: r.bottom + 2 })),
  onExtractorMenu: fn((r: DOMRect) => openMenu([{ label: "CSV", checked: true }, { label: "TSV" }, { label: "JSON" }, { label: "Markdown" }, { label: "SQL Inserts" }], { x: r.left, y: r.bottom + 2, title: "Data Extractors" })),
  onManageColumns: osd("Manage Columns"),
  onColumnSearch: osd("Find Column"),
  onOptions: fn((r: DOMRect) => openMenu([{ label: "Show Column Comments" }, { label: "Auto-fit Columns", checked: true }], { x: r.left, y: r.bottom + 2 })),
};

const meta = {
  title: "Datum/Grid/GridToolbar",
  component: GridToolbar,
  tags: ["autodocs"],
  decorators: [withHosts],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The result toolbar over a grid: reload and cancel, the edit group (add, delete, revert, preview, submit), the Tx mode widget with Commit / Roll Back, DDL, SQL, the extractor, export, " +
          "and the view toggles (table / text, Find, local filter, record view, transpose, Manage Columns, Find Column). Every button is a callback: a button without a handler is hidden or disabled, " +
          "so a read-only result gets a shorter bar. When it is narrow the trailing buttons fold into a `»` overflow menu. Tooltips carry the shortcuts.",
      },
    },
  },
  args: { ...handlers, editable: true, hasChanges: false, emptyResult: false, running: false, txMode: "Auto", extractor: "CSV", findOpen: false, localFilterActive: false, recordViewOpen: false, columnsHidden: false, transposed: false, pinned: false },
  argTypes: { txMode: { control: "inline-radio", options: ["Auto", "Manual"] }, extractor: { control: "text" } },
  render: (args) => {
    const [mode, setMode] = createSignal<ViewMode>("table");
    const [tr, setTr] = createSignal(!!args.transposed);
    const [lf, setLf] = createSignal(true);
    return (
      <div style={{ "max-width": "1100px", border: "1px solid var(--dg-border)", background: "var(--dg-editor-bg)" }}>
        <GridToolbar
          {...(args as GridToolbarProps)}
          viewMode={mode()}
          onViewModeChange={setMode}
          transposed={tr()}
          onTransposeChange={setTr}
          localFilterEnabled={lf()}
          onLocalFilterEnabledChange={setLf}
          onClearLocalFilter={osd("Clear Local Filter")}
          onFind={osd("Find")}
          onRecordView={osd("Record View")}
        />
      </div>
    );
  },
} satisfies Meta<typeof GridToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: { docs: { description: { story: "An editable table result with every handler wired." } } },
};

export const WithPendingChanges: Story = {
  args: { hasChanges: true },
  parameters: { docs: { description: { story: "Pending changes: revert, preview and the green Submit are enabled." } } },
};

export const Loading: Story = {
  args: { running: true },
  parameters: { docs: { description: { story: "A statement is running: Cancel is enabled." } } },
};

export const ReadOnlyResult: Story = {
  args: { editable: false },
  parameters: { docs: { description: { story: "A query result without a table: no edit group and no Tx widget." } } },
};

export const ManualTransaction: Story = {
  args: { txMode: "Manual", txActive: true, onCommit: osd("Commit"), onRollback: osd("Roll Back") },
  parameters: { docs: { description: { story: "Manual transaction mode: Commit and Roll Back appear after the Tx widget." } } },
};

export const Error: Story = {
  args: { txMode: "Manual", txActive: true, txFailed: true, onCommit: osd("Commit"), onRollback: osd("Roll Back") },
  parameters: { docs: { description: { story: "A failed transaction: the Tx widget turns red and reads \"(failed)\"." } } },
};

export const TogglesOn: Story = {
  args: { findOpen: true, localFilterActive: true, recordViewOpen: true, columnsHidden: true, columnSearchOpen: true, pinned: true },
  parameters: { docs: { description: { story: "Toggles pressed: Find, local filter, record view, Find Column and pin; hidden columns put a dot on Manage Columns." } } },
};

export const Narrow: Story = {
  parameters: { docs: { description: { story: "In a 420 px frame the trailing buttons fold into the overflow menu." } } },
  render: (args) => (
    <div style={{ width: "420px", border: "1px solid var(--dg-border)", background: "var(--dg-editor-bg)" }}>
      <GridToolbar {...(args as GridToolbarProps)} />
    </div>
  ),
};
